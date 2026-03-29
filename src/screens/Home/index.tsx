import { useState, useEffect, useRef } from 'react'
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, TextInput, Image, Animated, Easing } from 'react-native'
import { Svg, Defs, RadialGradient, Stop, Circle, Line, Polyline, Path } from 'react-native-svg'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '../../navigation/types'
import { useBalance } from '../../hooks/useBalance'
import { useAI } from '../../context/AIContext'
import Header from '../../components/layout/Header'

type Props = NativeStackScreenProps<HomeStackParamList, 'HomeMain'>

const AI_PLACEHOLDERS = [
  'swap 0.5 SOL → USDC',
  'send 1 SOL to mom',
  'save contact Alice',
  'buy SOL if price drops 10%',
  'show my balance',
]

function OrbBackground() {
  const pulse = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 4000, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(pulse, { toValue: 0, duration: 4000, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start()
  }, [])

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] })
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.13, 0.22] })

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center' }}>
      <Animated.View style={{ marginTop: 60, width: 320, height: 320, opacity, transform: [{ scale }] }}>
        <Svg width={320} height={320} viewBox="0 0 320 320">
          <Defs>
            <RadialGradient id="orb" cx="50%" cy="50%" r="50%">
              <Stop offset="0%"   stopColor="#ABFF7A" stopOpacity={1}   />
              <Stop offset="45%"  stopColor="#7AE8FF" stopOpacity={0.7} />
              <Stop offset="100%" stopColor="#B87AFF" stopOpacity={0}   />
            </RadialGradient>
          </Defs>
          <Circle cx={160} cy={160} r={160} fill="url(#orb)" />
        </Svg>
      </Animated.View>
    </View>
  )
}

export default function HomeScreen({ navigation }: Props) {
  const { balances, isLoading, refresh, hasError } = useBalance()
  const { sendMessage } = useAI()
  const [aiInput, setAiInput] = useState('')
  const [phIdx, setPhIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setPhIdx(i => (i + 1) % AI_PLACEHOLDERS.length), 3000)
    return () => clearInterval(id)
  }, [])

  const hasUsdValues = balances.some(b => b.usdValue !== undefined && b.usdValue > 0)
  const totalUsd = balances.reduce((s, b) => s + (b.usdValue ?? 0), 0)
  const sol = balances.find(b => b.meta.symbol === 'SOL')

  function handleAiSubmit() {
    if (!aiInput.trim()) return
    const text = aiInput.trim()
    setAiInput('')
    sendMessage(text).catch(() => {})
    navigation.getParent()?.navigate('AI')
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }}>
      <OrbBackground />

      <Header />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor="#ABFF7A" />}
      >
        {/* ── Balance ── */}
        <View style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>
            Total Balance
          </Text>

          {isLoading && balances.length === 0 ? (
            <View style={{ alignItems: 'center', gap: 8 }}>
              <View style={{ width: 160, height: 44, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.08)' }} />
              <View style={{ width: 80, height: 14, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.06)' }} />
            </View>
          ) : hasUsdValues ? (
            <>
              <Text style={{ color: '#fff', fontSize: 42, fontWeight: 'bold', letterSpacing: -1 }}>
                {hasError && balances.length === 0
                  ? '--'
                  : `$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.35)', fontSize: 13, marginTop: 4 }}>
                {(sol?.amount ?? 0).toFixed(4)} SOL
              </Text>
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Text style={{ color: '#fff', fontSize: 42, fontWeight: 'bold', letterSpacing: -1 }}>
                {(sol?.amount ?? 0).toFixed(4)}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 20, fontWeight: '500', marginBottom: 6 }}>SOL</Text>
            </View>
          )}
        </View>

        {/* ── Action Buttons ── */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 20, paddingHorizontal: 16 }}>
          {[
            {
              label: 'Send', onPress: () => navigation.navigate('Send'),
              icon: (
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1={22} y1={2} x2={11} y2={13} stroke="black" strokeWidth={2.5} />
                  <Polyline points="22 2 15 22 11 13 2 9 22 2" stroke="black" strokeWidth={2.5} fill="none" />
                </Svg>
              ),
            },
            {
              label: 'Receive', onPress: () => navigation.navigate('Receive'),
              icon: (
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="8 17 12 21 16 17" stroke="black" strokeWidth={2.5} fill="none" />
                  <Line x1={12} y1={12} x2={12} y2={21} stroke="black" strokeWidth={2.5} />
                  <Path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29" stroke="black" strokeWidth={2.5} fill="none" />
                </Svg>
              ),
            },
            {
              label: 'Swap', onPress: () => navigation.navigate('Swap'),
              icon: (
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="17 1 21 5 17 9" stroke="black" strokeWidth={2.5} fill="none" />
                  <Path d="M3 11V9a4 4 0 0 1 4-4h14" stroke="black" strokeWidth={2.5} fill="none" />
                  <Polyline points="7 23 3 19 7 15" stroke="black" strokeWidth={2.5} fill="none" />
                  <Path d="M21 13v2a4 4 0 0 1-4 4H3" stroke="black" strokeWidth={2.5} fill="none" />
                </Svg>
              ),
            },
          ].map(({ label, onPress, icon }) => (
            <TouchableOpacity
              key={label}
              onPress={onPress}
              activeOpacity={0.8}
              style={{ flex: 1, alignItems: 'center', backgroundColor: '#ABFF7A', borderRadius: 18, paddingVertical: 12, gap: 6 }}
            >
              {icon}
              <Text style={{ color: '#000', fontSize: 12, fontWeight: '600' }}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Token List ── */}
        {isLoading && balances.length === 0 ? (
          <View style={{ marginHorizontal: 16, backgroundColor: '#111', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', borderRadius: 24, overflow: 'hidden' }}>
            {[0, 1, 2].map(i => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)' }} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ height: 11, width: 56, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 6 }} />
                  <View style={{ height: 9, width: 88, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 6 }} />
                </View>
                <View style={{ gap: 6, alignItems: 'flex-end' }}>
                  <View style={{ height: 11, width: 48, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 6 }} />
                  <View style={{ height: 9, width: 28, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 6 }} />
                </View>
              </View>
            ))}
          </View>
        ) : balances.length > 0 ? (
          <View style={{ marginHorizontal: 16, backgroundColor: '#111', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', borderRadius: 24, overflow: 'hidden' }}>
            {balances.map((b, i) => (
              <View key={b.meta.symbol}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 }}>
                  {b.meta.logoUri ? (
                    <Image source={{ uri: b.meta.logoUri }} style={{ width: 36, height: 36, borderRadius: 18 }} />
                  ) : (
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{b.meta.symbol.slice(0, 2)}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>{b.meta.symbol}</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 1 }}>{b.meta.name}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>
                      {b.amount.toFixed(b.meta.symbol === 'SOL' ? 4 : 2)}
                    </Text>
                    {b.usdValue !== undefined && b.usdValue > 0 && (
                      <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 1 }}>
                        ${b.usdValue.toFixed(2)}
                      </Text>
                    )}
                  </View>
                </View>
                {i < balances.length - 1 && (
                  <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: 16 }} />
                )}
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* ── AI Input Bar ── */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', backgroundColor: '#000' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 18, paddingHorizontal: 16 }}>
          <TextInput
            value={aiInput}
            onChangeText={setAiInput}
            placeholder={`Ask "${AI_PLACEHOLDERS[phIdx]}"`}
            placeholderTextColor="rgba(255,255,255,0.25)"
            style={{ flex: 1, paddingVertical: 12, fontSize: 14, color: '#fff' }}
            onSubmitEditing={handleAiSubmit}
            returnKeyType="send"
          />
          <TouchableOpacity onPress={handleAiSubmit} disabled={!aiInput.trim()} style={{ marginLeft: 8, opacity: !aiInput.trim() ? 0.3 : 1 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#ABFF7A', alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <Line x1={22} y1={2} x2={11} y2={13} stroke="black" strokeWidth={2.5} />
                <Polyline points="22 2 15 22 11 13 2 9 22 2" stroke="black" strokeWidth={2.5} fill="none" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}
