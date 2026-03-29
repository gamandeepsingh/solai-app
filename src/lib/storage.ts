import AsyncStorage from '@react-native-async-storage/async-storage'
import type { EncryptedKeystore, Network, WalletEntry } from '../types/wallet'
import type { Contact } from '../types/contacts'
import type { ScheduledJob } from '../types/agent'
import type { ConditionalOrder } from '../types/orders'
import type { TxRecord } from '../types/history'

type LocalData = {
  wallets: WalletEntry[]
  activeWalletId: string
  cachedSolBalance: number
  cachedUsdcBalance: number
  cachedUsdtBalance: number
  contacts: Contact[]
  scheduledJobs: ScheduledJob[]
  conditionalOrders: ConditionalOrder[]
  txLog: TxRecord[]
}

type SyncData = {
  theme: 'light' | 'dark'
  network: Network
  openrouterApiKey: string
  aiModel: string
  walletName: string
  customRpcUrl: string
}

export async function getLocal<K extends keyof LocalData>(key: K): Promise<LocalData[K] | undefined> {
  const raw = await AsyncStorage.getItem(`local:${key}`)
  if (raw == null) return undefined
  return JSON.parse(raw)
}

export async function setLocal<K extends keyof LocalData>(key: K, value: LocalData[K]): Promise<void> {
  await AsyncStorage.setItem(`local:${key}`, JSON.stringify(value))
}

export async function removeLocal(key: keyof LocalData): Promise<void> {
  await AsyncStorage.removeItem(`local:${key}`)
}

export async function getSync<K extends keyof SyncData>(key: K): Promise<SyncData[K] | undefined> {
  const raw = await AsyncStorage.getItem(`sync:${key}`)
  if (raw == null) return undefined
  try { return JSON.parse(raw) } catch { return raw as SyncData[K] }
}

export async function setSync<K extends keyof SyncData>(key: K, value: SyncData[K]): Promise<void> {
  await AsyncStorage.setItem(`sync:${key}`, JSON.stringify(value))
}
