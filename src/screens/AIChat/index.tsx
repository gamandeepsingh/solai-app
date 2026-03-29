import { useState, useRef, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Image, Linking } from 'react-native'
import { Svg, Line, Polyline, Path, Rect, Circle } from 'react-native-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import Markdown from 'react-native-markdown-display'
import { useAI } from '../../context/AIContext'
import { useWallet } from '../../context/WalletContext'
import { getSync } from '../../lib/storage'
import { removeScheduledJob } from '../../lib/scheduler'
import Spinner from '../../components/ui/Spinner'

const AI_PLACEHOLDERS = ['swap 0.5 SOL → USDC', 'send 1 SOL to mom', 'save contact Alice', 'buy SOL if price drops 10%', 'show my balance']

const ACTION_LABELS: Record<string, string> = {
  send: 'Send', swap: 'Swap', schedule: 'Recurring Payment', conditional_order: 'Conditional Order',
  balance: 'Wallet Balance', add_contact: 'Add Contact', list_schedules: 'Recurring Payments',
}

type Row = { label: string; value: string }

function buildRows(kind: string, params: any): Row[] {
  if (kind === 'send') return [
    { label: 'To', value: params.recipientLabel },
    { label: 'Amount', value: `${params.amount.toFixed(params.token === 'SOL' ? 6 : 2)} ${params.token}` },
    ...(params.usdEquivalent ? [{ label: 'USD Value', value: `$${params.usdEquivalent.toFixed(2)}` }] : []),
    { label: 'Est. Fee', value: '~0.000005 SOL' },
  ]

  if (kind === 'swap') return [
    { label: 'From', value: `${params.inputAmount} ${params.inputToken}` },
    { label: 'To (est.)', value: params.estimatedOutput ? `${params.estimatedOutput.toFixed(params.outputToken === 'SOL' ? 6 : 2)} ${params.outputToken}` : '—' },
    { label: 'Route', value: params.routeLabel ?? 'Jupiter' },
    { label: 'Price Impact', value: params.priceImpactPct ? `${params.priceImpactPct}%` : '<0.01%' },
    { label: 'Slippage', value: `${(params.slippageBps / 100).toFixed(1)}%` },
  ]

  if (kind === 'schedule') return [
    { label: 'Send', value: `${params.action.amount.toFixed(params.action.token === 'SOL' ? 6 : 2)} ${params.action.token}` },
    { label: 'To', value: params.action.recipientLabel },
    { label: 'Frequency', value: params.intervalLabel },
    { label: 'Next Run', value: new Date(params.nextRun).toLocaleDateString() },
  ]

  if (kind === 'conditional_order') return [
    { label: 'Buy', value: `${params.spendAmount} ${params.spendToken} → ${params.buyToken}` },
    { label: 'Trigger', value: `${params.buyToken} ${params.direction === 'below' ? 'drops to' : 'rises to'} $${params.triggerPrice.toFixed(2)}` },
    { label: 'Change', value: `${params.percentChange > 0 ? '+' : ''}${params.percentChange}% from $${params.basePrice.toFixed(2)}` },
    { label: 'Execution', value: 'Auto via Jupiter' },
  ]

  if (kind === 'balance') return [
    { label: 'SOL', value: `${params.solBalance.toFixed(4)} SOL${params.solUsdValue ? ` (~$${params.solUsdValue.toFixed(2)})` : ''}` },
    { label: 'USDC', value: `${params.usdcBalance.toFixed(2)} USDC` },
    { label: 'USDT', value: `${params.usdtBalance.toFixed(2)} USDT` },
    ...(params.totalUsdValue ? [{ label: 'Total', value: `$${params.totalUsdValue.toFixed(2)} USD` }] : []),
  ]

  if (kind === 'add_contact') return [
    { label: 'Name', value: params.name },
    { label: 'Address', value: `${params.address.slice(0, 8)}...${params.address.slice(-8)}` },
  ]

  return []
}

function ActionCard({ msg, onConfirm, onCancel }: { msg: any; onConfirm: () => void; onCancel: () => void }) {
  const { action, actionState, txSignature, errorMessage } = msg
  if (!action) return null
  const { kind, params } = action
  const [cancelledIds, setCancelledIds] = useState<Set<string>>(new Set())

  const rows = buildRows(kind, params)

  const iconFor = (k: string) => {
    if (k === 'send') return <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><Line x1={22} y1={2} x2={11} y2={13} /><Polyline points="22 2 15 22 11 13 2 9 22 2" /></Svg>
    if (k === 'swap') return <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><Polyline points="17 1 21 5 17 9" /><Path d="M3 11V9a4 4 0 0 1 4-4h14" /><Polyline points="7 23 3 19 7 15" /><Path d="M21 13v2a4 4 0 0 1-4 4H3" /></Svg>
    if (k === 'schedule' || k === 'list_schedules') return <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><Polyline points="17 1 21 5 17 9" /><Path d="M3 11V9a4 4 0 0 1 4-4h14" /><Polyline points="7 23 3 19 7 15" /><Path d="M21 13v2a4 4 0 0 1-4 4H3" /></Svg>
    if (k === 'conditional_order') return <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><Polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><Polyline points="16 7 22 7 22 13" /></Svg>
    if (k === 'balance') return <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><Rect x={2} y={7} width={20} height={14} rx={2} ry={2} /><Path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></Svg>
    if (k === 'add_contact') return <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><Circle cx={12} cy={7} r={4} /><Line x1={19} y1={8} x2={19} y2={14} /><Line x1={22} y1={11} x2={16} y2={11} /></Svg>
    return null
  }

  if (kind === 'list_schedules') {
    const jobs = (params.jobs ?? []).filter((j: any) => !cancelledIds.has(j.id))
    return (
      <View className="mt-2 bg-[#111] border border-white/10 rounded-2xl overflow-hidden" style={{ width: 260 }}>
        <View className="px-4 pt-3.5 pb-2 border-b border-white/10 flex-row items-center" style={{ gap: 6 }}>
          {iconFor(kind)}
          <Text className="text-white text-xs font-semibold">Recurring Payments</Text>
        </View>
        <View className="px-4 py-3" style={{ gap: 10 }}>
          {jobs.length === 0 ? (
            <Text className="text-white/40 text-xs">All recurring payments stopped.</Text>
          ) : jobs.slice(0, 4).map((j: any) => (
            <View key={j.id} className="flex-row items-center justify-between" style={{ gap: 8 }}>
              <View className="flex-1">
                <Text className="text-white text-xs" numberOfLines={1}>{j.action.amount.toFixed(j.action.token === 'SOL' ? 6 : 2)} {j.action.token} → {j.action.recipientLabel}</Text>
                <Text className="text-white/40 text-[10px]">{j.intervalLabel}</Text>
              </View>
              <TouchableOpacity
                onPress={async () => {
                  await removeScheduledJob(j.id)
                  setCancelledIds(prev => new Set([...prev, j.id]))
                }}
                className="border border-red-500/30 rounded-xl px-2 py-1"
              >
                <Text className="text-red-400 text-[10px]">Stop</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>
    )
  }

  return (
    <View className="mt-2 bg-[#111] border border-white/10 rounded-2xl overflow-hidden" style={{ width: 260 }}>
      <View className="px-4 pt-3.5 pb-2 border-b border-white/10 flex-row items-center" style={{ gap: 6 }}>
        {iconFor(kind)}
        <Text className="text-white text-xs font-semibold">{ACTION_LABELS[kind] ?? kind}</Text>
      </View>

      <View className="px-4 py-3" style={{ gap: 6 }}>
        {rows.map(r => (
          <View key={r.label} className="flex-row items-center justify-between" style={{ gap: 8 }}>
            <Text className="text-white/40 text-xs">{r.label}</Text>
            <Text className="text-white text-xs" numberOfLines={1}>{r.value}</Text>
          </View>
        ))}
      </View>

      {actionState === 'pending' && kind !== 'balance' && (
        <View className="px-4 pb-4 flex-row" style={{ gap: 8 }}>
          <TouchableOpacity onPress={onConfirm} className="flex-1 bg-[#ABFF7A] rounded-xl py-2 items-center">
            <Text style={{ color: '#000', fontWeight: '700', fontSize: 13 }}>Confirm</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onCancel} className="flex-1 border border-white/20 rounded-xl py-2 items-center">
            <Text className="text-white/60 text-sm">Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {actionState === 'executing' && (
        <View className="px-4 pb-4 flex-row items-center" style={{ gap: 8 }}>
          <Spinner />
          <Text className="text-white/50 text-xs">Processing…</Text>
        </View>
      )}

      {actionState === 'done' && (
        <View className="px-4 pb-4" style={{ gap: 6 }}>
          <View className="flex-row items-center" style={{ gap: 6 }}>
            <Text className="text-[#ABFF7A] text-xs font-semibold">✓ Done</Text>
            {txSignature ? <Text className="text-white/30 text-[10px]">{txSignature.slice(0, 8)}…</Text> : null}
          </View>
          {txSignature && (
            <TouchableOpacity onPress={() => Linking.openURL(`https://solscan.io/tx/${txSignature}`)}>
              <Text className="text-[#ABFF7A] text-[10px]">View on Solscan →</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {actionState === 'error' && (
        <View className="px-4 pb-4" style={{ gap: 8 }}>
          <Text className="text-red-400 text-xs">{errorMessage ?? 'Failed'}</Text>
          <TouchableOpacity onPress={onConfirm} className="bg-[#ABFF7A] rounded-xl py-2 items-center">
            <Text style={{ color: '#000', fontWeight: '700', fontSize: 13 }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {actionState === 'cancelled' && (
        <View className="px-4 pb-4">
          <Text className="text-white/30 text-xs">Cancelled</Text>
        </View>
      )}
    </View>
  )
}

const SUGGESTIONS = [
  { label: 'Swap 0.1 SOL → USDC', icon: '⇄' },
  { label: 'Send $5 to mom', icon: '↗' },
  { label: 'Check my balance', icon: '◈' },
]

export default function AIChatScreen() {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<any>()
  const { messages, isStreaming, hasKey, sendMessage, confirmAction, cancelAction, clearMessages, abort } = useAI()
  const { network } = useWallet()
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [phIdx, setPhIdx] = useState(0)
  const [localHasKey, setLocalHasKey] = useState(hasKey)
  const scrollRef = useRef<ScrollView>(null)

  useEffect(() => {
    const id = setInterval(() => setPhIdx(i => (i + 1) % AI_PLACEHOLDERS.length), 3000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => { setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100) }, [messages])

  useEffect(() => { setLocalHasKey(hasKey) }, [hasKey])

  useFocusEffect(useCallback(() => {
    getSync('openrouterApiKey').then(k => setLocalHasKey(!!k))
  }, []))

  async function handleSend(text?: string) {
    const msg = (text ?? input).trim()
    if (!msg || isStreaming) return
    setInput('')
    setError('')
    try { await sendMessage(msg) }
    catch (e: any) { setError(e?.message ?? 'Failed') }
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-black" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Header */}
      <View
        style={{ paddingTop: insets.top + 8 }}
        className="px-4 pb-3 border-b border-white/5 flex-row items-center"
      >
        <View className="w-8 h-8 rounded-full bg-[#ABFF7A]/10 items-center justify-center mr-3">
          <Image source={require('../../../assets/solai-icon.png')} style={{ width: 16, height: 16 }} />
        </View>
        <View className="flex-1">
          <Text className="text-white text-sm font-bold">SOLAI Assistant</Text>
          <Text className="text-white/30 text-[10px]">
            {isStreaming ? 'Thinking…' : 'Online'} · <Text className="capitalize">{network}</Text>
          </Text>
        </View>
        <View className="flex-row items-center" style={{ gap: 4 }}>
          {isStreaming && (
            <TouchableOpacity onPress={abort} className="px-2 py-1 rounded-full bg-red-500/10">
              <Text className="text-red-400 text-xs">Stop</Text>
            </TouchableOpacity>
          )}
          {messages.length > 0 && !isStreaming && (
            <TouchableOpacity onPress={clearMessages} className="w-8 h-8 rounded-full items-center justify-center">
              <Text className="text-white/30 text-xs">✕</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            className="w-8 h-8 rounded-full items-center justify-center"
          >
            <Text className="text-white/50" style={{ fontSize: 16 }}>⚙</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages */}
      <ScrollView ref={scrollRef} className="flex-1" contentContainerStyle={{ padding: 16, gap: 12 }}>

        {/* Empty state — no key */}
        {messages.length === 0 && !localHasKey && (
          <View className="flex-1 items-center mt-16" style={{ gap: 12 }}>
            <View className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 items-center justify-center">
              <Text style={{ fontSize: 20 }}>🔑</Text>
            </View>
            <Text className="text-white/60 text-sm text-center">Add your OpenRouter API key in Settings to start chatting</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Settings')}
              className="px-4 py-2 rounded-full bg-[#ABFF7A]/10 border border-[#ABFF7A]/20"
            >
              <Text className="text-[#ABFF7A] text-xs font-semibold">Go to Settings</Text>
            </TouchableOpacity>
            <Text className="text-white/20 text-[10px]">Don't have a key?</Text>
            <Text className="text-[#ABFF7A]/50 text-[10px] underline">Get one free at openrouter.ai</Text>
          </View>
        )}

        {/* Empty state — has key */}
        {messages.length === 0 && localHasKey && (
          <View className="flex-1 items-center mt-12" style={{ gap: 8 }}>
            <View className="w-12 h-12 rounded-2xl bg-[#ABFF7A]/10 items-center justify-center mb-2">
              <Text className="text-[#ABFF7A]" style={{ fontSize: 20 }}>✦</Text>
            </View>
            <Text className="text-white/80 text-sm font-medium">What can I help you with?</Text>
            <Text className="text-white/40 text-xs">Try one of these</Text>
            <View className="flex-row flex-wrap justify-center mt-2" style={{ gap: 8, maxWidth: 280 }}>
              {SUGGESTIONS.map((s, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => handleSend(s.label)}
                  activeOpacity={0.75}
                  className="flex-row items-center rounded-full border border-white/10 bg-white/5 px-3 py-1.5"
                  style={{ gap: 6 }}
                >
                  <Text className="text-white/50 text-xs">{s.icon}</Text>
                  <Text className="text-white text-xs">{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Messages */}
        {messages.filter(m => m.role !== 'system').map(msg => (
          <View key={msg.id} className={`flex-row ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <View style={{ maxWidth: '82%' }}>
              {/* Bubble (only if no action OR content exists) */}
              {(!msg.action || msg.content) && (
                <View
                  className="rounded-2xl px-4 py-2.5"
                  style={msg.role === 'user'
                    ? { backgroundColor: '#ABFF7A', borderBottomRightRadius: 4 }
                    : { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderBottomLeftRadius: 4 }
                  }
                >
                  {msg.content
                    ? msg.role === 'assistant'
                      ? (
                        <Markdown
                          style={{
                            body: { color: '#fff', fontSize: 14, lineHeight: 20 },
                            paragraph: { marginTop: 0, marginBottom: 8 },
                            link: { color: '#ABFF7A' },
                            strong: { fontWeight: '700' },
                            code_inline: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4 },
                            list_item: { flexDirection: 'row', alignItems: 'flex-start' },
                          }}
                        >
                          {msg.content}
                        </Markdown>
                      )
                      : <Text style={{ color: '#000', fontSize: 14, lineHeight: 20 }}>{msg.content}</Text>
                    : isStreaming ? <Spinner /> : null
                  }
                </View>
              )}

              {/* Action card */}
              {msg.action && (
                <ActionCard
                  msg={msg}
                  onConfirm={() => confirmAction(msg.id)}
                  onCancel={() => cancelAction(msg.id)}
                />
              )}
            </View>
          </View>
        ))}

        {isStreaming && messages[messages.length - 1]?.role !== 'assistant' && (
          <View className="self-start"><Spinner /></View>
        )}
        {error ? <Text className="text-red-400 text-xs text-center">{error}</Text> : null}
      </ScrollView>

      {/* Input */}
      <View className="px-4 pb-4 border-t border-white/5 bg-black" style={{ paddingTop: 10 }}>
        <View className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl px-4">
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={localHasKey ? `Ask "${AI_PLACEHOLDERS[phIdx]}"` : 'Set up API key in Settings first'}
            placeholderTextColor="rgba(255,255,255,0.25)"
            className="flex-1 py-3 text-sm text-white"
            style={{ fontFamily: 'Outfit_400Regular' }}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
            editable={localHasKey}
          />
          <TouchableOpacity
            onPress={isStreaming ? abort : () => handleSend()}
            disabled={!isStreaming && (!input.trim() || !localHasKey)}
            className="ml-2"
            style={{ opacity: (!isStreaming && (!input.trim() || !localHasKey)) ? 0.3 : 1 }}
          >
            <View
              className="w-7 h-7 rounded-full items-center justify-center"
              style={{ backgroundColor: isStreaming ? '#ef4444' : '#ABFF7A' }}
            >
              {isStreaming ? (
                <Text style={{ fontSize: 12, color: '#fff' }}>■</Text>
              ) : (
                <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1={22} y1={2} x2={11} y2={13} stroke="black" strokeWidth={2.5} />
                  <Polyline points="22 2 15 22 11 13 2 9 22 2" stroke="black" strokeWidth={2.5} fill="none" />
                </Svg>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}
