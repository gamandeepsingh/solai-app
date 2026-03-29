import { useState, useEffect, useCallback, useRef } from 'react'
import { getSolBalance, getUsdcBalance, getUsdtBalance } from '../lib/solana'
import { fetchPrices } from '../lib/prices'
import { getLocal, setLocal } from '../lib/storage'
import { SOL_META, USDC_META, USDT_META } from '../lib/tokens'
import { useWallet } from '../context/WalletContext'
import type { TokenBalance } from '../types/tokens'

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Timeout')), ms)),
  ])
}

export function useBalance() {
  const { account, network, isLocked } = useWallet()
  const [balances, setBalances] = useState<TokenBalance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const prevNetworkRef = useRef(network)

  // Load cached balances immediately so the UI never shows blank on first mount
  useEffect(() => {
    Promise.all([
      getLocal('cachedSolBalance'),
      getLocal('cachedUsdcBalance'),
      getLocal('cachedUsdtBalance'),
    ]).then(([sol, usdc, usdt]) => {
      if (sol !== undefined) {
        setBalances([
          { meta: SOL_META, amount: sol ?? 0 },
          { meta: USDC_META, amount: usdc ?? 0 },
          { meta: USDT_META, amount: usdt ?? 0 },
        ])
        setIsLoading(false)
      }
    })
  }, [])

  const refresh = useCallback(async () => {
    if (!account || isLocked) return

    // Clear stale data immediately when the network changes
    if (prevNetworkRef.current !== network) {
      prevNetworkRef.current = network
      setBalances([])
    }

    setIsLoading(true)
    setHasError(false)
    try {
      const [sol, usdc, usdt, prices] = await withTimeout(
        Promise.all([
          getSolBalance(account.publicKey, network),
          getUsdcBalance(account.publicKey, network),
          getUsdtBalance(account.publicKey, network),
          fetchPrices(['solana', 'usd-coin', 'tether']).catch(() => ({} as Record<string, number>)),
        ]),
        15000
      )
      setBalances([
        { meta: SOL_META, amount: sol, usdValue: sol * (prices['solana'] ?? 0) },
        { meta: USDC_META, amount: usdc, usdValue: usdc * (prices['usd-coin'] ?? 1) },
        { meta: USDT_META, amount: usdt, usdValue: usdt * (prices['tether'] ?? 1) },
      ])
      // Only persist mainnet balances as the warm-start cache
      if (network === 'mainnet') {
        setLocal('cachedSolBalance', sol)
        setLocal('cachedUsdcBalance', usdc)
        setLocal('cachedUsdtBalance', usdt)
      }
    } catch {
      setHasError(true)
    }
    setIsLoading(false)
  }, [account, network, isLocked])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 15_000)
    return () => clearInterval(id)
  }, [refresh])

  return { balances, isLoading, refresh, hasError }
}
