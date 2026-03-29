const BASE = 'https://api.coingecko.com/api/v3'

export interface PriceMap { [coinId: string]: number }

export async function fetchPrices(coinIds: string[] = ['solana', 'usd-coin']): Promise<PriceMap> {
  const p = new URLSearchParams({ ids: coinIds.join(','), vs_currencies: 'usd' })
  const res = await fetch(`${BASE}/simple/price?${p}`)
  if (!res.ok) throw new Error(`CoinGecko error ${res.status}`)
  const data = await res.json()
  const out: PriceMap = {}
  for (const id of coinIds) out[id] = data[id]?.usd ?? 0
  return out
}

export async function getTokenPrice(coinId: string): Promise<number> {
  const prices = await fetchPrices([coinId])
  return prices[coinId] ?? 0
}

export async function getSolPrice(): Promise<number> {
  return getTokenPrice('solana')
}

export async function convertUsdToToken(usdAmount: number, token: 'SOL' | 'USDC' | 'USDT'): Promise<number> {
  const coinId = token === 'SOL' ? 'solana' : token === 'USDC' ? 'usd-coin' : 'tether'
  const price = await getTokenPrice(coinId)
  if (!price) throw new Error('Could not fetch price — try again')
  return usdAmount / price
}
