import { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { getOrders, cancelOrder } from '../../lib/orders'
import { useToast } from '../../components/ui/Toast'
import type { ConditionalOrder } from '../../types/orders'
import Header from '../../components/layout/Header'

export default function OrdersScreen() {
  const insets = useSafeAreaInsets()
  const { toast } = useToast()
  const [orders, setOrders] = useState<ConditionalOrder[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    setOrders(await getOrders())
    setIsLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  useFocusEffect(useCallback(() => { load() }, [load]))

  async function handleCancel(id: string) {
    await cancelOrder(id)
    setOrders(prev => prev.filter(o => o.id !== id))
    toast('Order cancelled', 'info')
  }

  const pending = orders.filter(o => o.status === 'pending')
  const history = orders.filter(o => o.status !== 'pending')

  const statusColor = { executed: '#ABFF7A', failed: '#f87171', pending: '#94a3b8', cancelled: '#6b7280' }

  return (
    <View className="flex-1 bg-black">
      <Header />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={isLoading} onRefresh={load} tintColor="#ABFF7A" />}>
        <Text className="text-white text-lg font-bold py-3">Conditional Orders</Text>

        {orders.length === 0 && !isLoading && (
          <Text className="text-white/30 text-sm text-center mt-10">No orders yet{'\n'}Ask AI to create one</Text>
        )}

        {pending.length > 0 && (
          <>
            <Text className="text-white/40 text-xs mb-2 mt-2">Active</Text>
            {pending.map(o => (
              <View key={o.id} className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-white text-sm font-semibold">Buy {o.buyToken} with {o.spendAmount} {o.spendToken}</Text>
                  <TouchableOpacity onPress={() => handleCancel(o.id)} className="border border-red-500/30 rounded-xl px-2 py-1">
                    <Text className="text-red-400 text-xs">Cancel</Text>
                  </TouchableOpacity>
                </View>
                <Text className="text-white/40 text-xs">When {o.buyToken} {o.direction === 'below' ? 'drops to' : 'rises to'} ${o.triggerPrice.toFixed(2)}</Text>
                <Text className="text-white/20 text-xs">Base: ${o.basePrice.toFixed(2)} · Change: {o.percentChange > 0 ? '+' : ''}{o.percentChange}%</Text>
              </View>
            ))}
          </>
        )}

        {history.length > 0 && (
          <>
            <Text className="text-white/40 text-xs mb-2 mt-4">History</Text>
            {history.map(o => (
              <View key={o.id} className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2">
                <View className="flex-row items-center justify-between">
                  <Text className="text-white text-sm">Buy {o.buyToken} · {o.spendAmount} {o.spendToken}</Text>
                  <View className="rounded-full px-2 py-0.5" style={{ backgroundColor: `${statusColor[o.status]}20` }}>
                    <Text style={{ color: statusColor[o.status], fontSize: 10 }}>{o.status}</Text>
                  </View>
                </View>
                {o.txSignature && <Text className="text-white/20 text-[10px] mt-1 font-mono">{o.txSignature.slice(0, 16)}…</Text>}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  )
}
