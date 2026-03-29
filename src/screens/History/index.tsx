import { useState, useEffect } from 'react'
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Linking } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useWallet } from '../../context/WalletContext'
import { fetchTxHistory, timeAgo } from '../../lib/history'
import type { TxRecord } from '../../types/history'
import Spinner from '../../components/ui/Spinner'
import { Svg, Polyline, Path, Circle } from 'react-native-svg'

export default function HistoryScreen() {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<any>()
  const { account, network } = useWallet()
  const [txs, setTxs] = useState<TxRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)

  async function load() {
    if (!account) return
    setIsLoading(true)
    const records = await fetchTxHistory(account.publicKey, network)
    setTxs(records)
    setIsLoading(false)
  }

  useEffect(() => { load() }, [account])

  const typeColor = (t: string) => t === 'send' ? '#f87171' : t === 'receive' ? '#ABFF7A' : t === 'swap' ? '#60a5fa' : '#94a3b8'

  function TypeIcon({ type }: { type: string }) {
    const color = typeColor(type)
    if (type === 'send') return (
      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 19V5" stroke={color} strokeWidth={2.5} />
        <Polyline points="5 12 12 5 19 12" stroke={color} strokeWidth={2.5} fill="none" />
      </Svg>
    )
    if (type === 'receive') return (
      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 5v14" stroke={color} strokeWidth={2.5} />
        <Polyline points="19 12 12 19 5 12" stroke={color} strokeWidth={2.5} fill="none" />
      </Svg>
    )
    return (
      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <Polyline points="17 1 21 5 17 9" stroke={color} strokeWidth={2.5} fill="none" />
        <Path d="M3 11V9a4 4 0 0 1 4-4h14" stroke={color} strokeWidth={2.5} fill="none" />
        <Polyline points="7 23 3 19 7 15" stroke={color} strokeWidth={2.5} fill="none" />
        <Path d="M21 13v2a4 4 0 0 1-4 4H3" stroke={color} strokeWidth={2.5} fill="none" />
      </Svg>
    )
  }

  return (
    <View className="flex-1 bg-black">
      <View style={{ paddingTop: insets.top + 8 }} className="px-4 pb-3 flex-row items-center justify-between border-b border-white/5">
        <Text className="text-white text-base font-bold">History</Text>
        <TouchableOpacity onPress={load} style={{ padding: 4 }}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="23 4 23 10 17 10" stroke="rgba(255,255,255,0.4)" strokeWidth={2} fill="none" />
            <Path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" stroke="rgba(255,255,255,0.4)" strokeWidth={2} fill="none" />
          </Svg>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, paddingTop: 8 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={load} tintColor="#ABFF7A" />}
      >
        {isLoading && txs.length === 0 && <View className="mt-10 items-center"><Spinner /></View>}
        {!isLoading && txs.length === 0 && (
          <View className="mt-16 items-center" style={{ gap: 8 }}>
            <Text className="text-white/30 text-sm">No transactions found</Text>
            <Text className="text-white/20 text-xs">Pull down to refresh</Text>
          </View>
        )}
        {txs.map(tx => (
          <TouchableOpacity
            key={tx.sig}
            activeOpacity={0.8}
            onPress={() => Linking.openURL(`https://solscan.io/tx/${tx.sig}`)}
            className="bg-white/5 border border-white/5 rounded-2xl px-4 py-3 mb-2 flex-row items-center justify-between"
          >
            <View className="flex-row items-center" style={{ gap: 12 }}>
              <View className="w-8 h-8 rounded-full items-center justify-center" style={{ backgroundColor: `${typeColor(tx.type)}20` }}>
                <TypeIcon type={tx.type} />
              </View>
              <View className="flex-1" style={{ minWidth: 0 }}>
                <View className="flex-row items-center" style={{ gap: 6 }}>
                  <Text className="text-white text-sm capitalize font-medium">{tx.type === 'unknown' ? 'Transaction' : tx.type}</Text>
                  {tx.status === 'error' && (
                    <View className="px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(248,113,113,0.2)' }}>
                      <Text className="text-[9px]" style={{ color: '#f87171', fontWeight: '600' }}>failed</Text>
                    </View>
                  )}
                </View>
                {tx.amount != null && tx.token ? (
                  <Text className="text-white/50 text-[10px]">{tx.amount.toFixed(4)} {tx.token}</Text>
                ) : (
                  <Text className="text-white/30 text-[10px] font-mono" numberOfLines={1}>{tx.sig.slice(0, 16)}…</Text>
                )}
                {tx.toOrFrom && (
                  <Text className="text-white/30 text-[9px] font-mono" numberOfLines={1}>{tx.toOrFrom.slice(0, 8)}…{tx.toOrFrom.slice(-8)}</Text>
                )}
              </View>
            </View>
            <View className="items-end">
              <Text className="text-white/30 text-[10px]">{timeAgo(tx.timestamp)}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  )
}
