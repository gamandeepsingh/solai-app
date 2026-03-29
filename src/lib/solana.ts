import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction, SystemProgram, sendAndConfirmTransaction, Keypair } from '@solana/web3.js'
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, createAssociatedTokenAccountInstruction } from '@solana/spl-token'
import nacl from 'tweetnacl'
import type { Network } from '../types/wallet'
import { USDC_MINT, USDT_MINT } from './tokens'

const ENDPOINTS: Record<Network, string> = {
  mainnet: 'https://api.mainnet-beta.solana.com',
  devnet:  'https://api.devnet.solana.com',
}

async function rpcFetch(endpoint: string, method: string, params: unknown[]): Promise<unknown> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || 'RPC error')
  return data.result
}

let _connection: Connection | null = null
let _currentNetwork: Network = 'mainnet'

export function getConnection(network: Network, customRpc?: string): Connection {
  const endpoint = customRpc || ENDPOINTS[network]
  if (_connection && _currentNetwork === network && !customRpc) return _connection
  _connection = new Connection(endpoint, 'confirmed')
  _currentNetwork = network
  return _connection
}

export async function getSolBalance(publicKey: string, network: Network): Promise<number> {
  const result = await rpcFetch(ENDPOINTS[network], 'getBalance', [publicKey]) as any
  return (result?.value ?? 0) / LAMPORTS_PER_SOL
}

async function getSplBalance(publicKey: string, network: Network, mintAddress: string): Promise<number> {
  const result = await rpcFetch(ENDPOINTS[network], 'getTokenAccountsByOwner', [
    publicKey,
    { mint: mintAddress },
    { encoding: 'jsonParsed' },
  ]) as any
  const accounts = result?.value ?? []
  if (!accounts.length) return 0
  return accounts.reduce((sum: number, acc: any) => {
    const tokenAmount = acc?.account?.data?.parsed?.info?.tokenAmount
    if (!tokenAmount) return sum
    if (tokenAmount.uiAmount != null) return sum + Number(tokenAmount.uiAmount)
    if (tokenAmount.amount != null && tokenAmount.decimals != null) {
      const amount = Number(tokenAmount.amount)
      const decimals = Number(tokenAmount.decimals)
      return sum + amount / Math.pow(10, decimals)
    }
    return sum
  }, 0)
}

export async function getUsdcBalance(publicKey: string, network: Network): Promise<number> {
  return getSplBalance(publicKey, network, USDC_MINT[network])
}

export async function getUsdtBalance(publicKey: string, network: Network): Promise<number> {
  return getSplBalance(publicKey, network, USDT_MINT[network])
}

function naclKeypairToSolana(keypair: nacl.SignKeyPair): Keypair {
  return Keypair.fromSecretKey(keypair.secretKey)
}

export async function sendSol(keypair: nacl.SignKeyPair, recipient: string, amount: number, network: Network): Promise<string> {
  const conn = getConnection(network)
  const solanaKeypair = naclKeypairToSolana(keypair)
  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: solanaKeypair.publicKey,
      toPubkey: new PublicKey(recipient),
      lamports: Math.round(amount * LAMPORTS_PER_SOL),
    })
  )
  return sendAndConfirmTransaction(conn, tx, [solanaKeypair])
}

async function sendSplToken(keypair: nacl.SignKeyPair, recipient: string, amount: number, mintAddress: string, network: Network): Promise<string> {
  const conn = getConnection(network)
  const solanaKeypair = naclKeypairToSolana(keypair)
  const mintKey = new PublicKey(mintAddress)
  const fromAta = await getAssociatedTokenAddress(mintKey, solanaKeypair.publicKey)
  const toKey = new PublicKey(recipient)
  const toAta = await getAssociatedTokenAddress(mintKey, toKey)

  const tx = new Transaction()
  try { await getAccount(conn, toAta) }
  catch { tx.add(createAssociatedTokenAccountInstruction(solanaKeypair.publicKey, toAta, toKey, mintKey)) }
  tx.add(createTransferInstruction(fromAta, toAta, solanaKeypair.publicKey, BigInt(Math.round(amount * 1_000_000))))
  return sendAndConfirmTransaction(conn, tx, [solanaKeypair])
}

export async function sendUsdc(keypair: nacl.SignKeyPair, recipient: string, amount: number, network: Network): Promise<string> {
  return sendSplToken(keypair, recipient, amount, USDC_MINT[network], network)
}

export async function sendUsdt(keypair: nacl.SignKeyPair, recipient: string, amount: number, network: Network): Promise<string> {
  return sendSplToken(keypair, recipient, amount, USDT_MINT[network], network)
}

export function isValidSolanaAddress(address: string): boolean {
  try { new PublicKey(address); return true }
  catch { return false }
}
