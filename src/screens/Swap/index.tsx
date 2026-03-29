import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Linking } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '../../navigation/types'
import { useWallet } from '../../context/WalletContext'
import { useBalance } from '../../hooks/useBalance'
import { useToast } from '../../components/ui/Toast'
import { getSwapQuote, executeSwap, type JupiterQuote } from '../../lib/jupiter'
import { logTx } from '../../lib/history'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import type { AgentToken } from '../../types/agent'

type Props = NativeStackScreenProps<HomeStackParamList, 'Swap'>
type Step = 'form' | 'confirm' | 'done'

const TOKENS: AgentToken[] = ['SOL', 'USDC', 'USDT']
const PRIMARY = '#ABFF7A'

export default function SwapScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const { keypair, network } = useWallet()
  const { balances, refresh } = useBalance()
  const { toast } = useToast()
  const [fromToken, setFromToken] = useState<AgentToken>('SOL')
  const [toToken, setToToken] = useState<AgentToken>('USDC')
  const [amount, setAmount] = useState('')
  const [quote, setQuote] = useState<JupiterQuote | null>(null)
  const [step, setStep] = useState<Step>('form')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [txSig, setTxSig] = useState('')

  const inputBalance = balances.find(b => b.meta.symbol === fromToken)?.amount ?? 0
  const estimatedOut = quote
    ? (Number(quote.outAmount) / (toToken === 'SOL' ? 1e9 : 1e6)).toFixed(toToken === 'SOL' ? 6 : 2)
    : null

  function selectFrom(t: AgentToken) {
    setFromToken(t)
    if (t === toToken) setToToken(TOKENS.find(x => x !== t) ?? 'USDC')
    setQuote(null)
    setError('')
  }

  function selectTo(t: AgentToken) {
    setToToken(t)
    if (t === fromToken) setFromToken(TOKENS.find(x => x !== t) ?? 'SOL')
    setQuote(null)
    setError('')
  }

  function flipTokens() {
    const prev = fromToken
    setFromToken(toToken)
    setToToken(prev)
    setAmount('')
    setQuote(null)
    setError('')
  }

  async function handleGetQuote() {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) return setError('Enter a valid amount')
    if (network !== 'mainnet') return setError('Swaps require mainnet — go to Settings → Network → Mainnet')
    if (amt > inputBalance) return setError('Insufficient balance')
    setIsLoading(true)
    setError('')
    try {
      const q = await getSwapQuote(fromToken, toToken, amt)
      setQuote(q)
      setStep('confirm')
    } catch (e: any) {
      setError(e?.message ?? 'Failed to fetch quote')
    }
    setIsLoading(false)
  }

  async function handleSwap() {
    if (!quote || !keypair) return
    setIsLoading(true)
    setError('')
    try {
      const freshQuote = await getSwapQuote(fromToken, toToken, parseFloat(amount))
      const sig = await executeSwap(freshQuote, keypair)
      await logTx({ sig, type: 'swap', timestamp: Date.now(), amount: parseFloat(amount), token: `${fromToken}→${toToken}`, status: 'success' })
      setTxSig(sig)
      setStep('done')
      toast('Swap complete!', 'success')
      refresh()
    } catch (e: any) {
      const raw = e?.message ?? 'Swap failed'
      const msg = raw.toLowerCase().includes('slippage') || raw.toLowerCase().includes('simulation')
        ? 'Quote expired — tap Swap to retry'
        : raw
      setError(msg)
      toast(msg, 'error')
    }
    setIsLoading(false)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#000' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Form Step ── */}
        {step === 'form' && (
          <View style={{ gap: 16 }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 4 }}>
              <Text style={{ color: PRIMARY, fontSize: 14 }}>← Back</Text>
            </TouchableOpacity>

            <View>
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 4 }}>Swap</Text>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>Jupiter DEX · Mainnet only</Text>
            </View>

            {/* From / Flip / To */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, marginBottom: 6 }}>From</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {TOKENS.map(t => {
                    const active = fromToken === t
                    return (
                      <TouchableOpacity
                        key={t}
                        onPress={() => selectFrom(t)}
                        style={{
                          flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
                          borderWidth: 1,
                          borderColor: active ? PRIMARY : 'rgba(255,255,255,0.12)',
                          backgroundColor: active ? PRIMARY : 'transparent',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '600', color: active ? '#000' : 'rgba(255,255,255,0.5)' }}>{t}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>

              <TouchableOpacity
                onPress={flipTokens}
                style={{
                  width: 36, height: 36, borderRadius: 18, marginBottom: 2,
                  borderWidth: 1, borderColor: `${PRIMARY}33`,
                  backgroundColor: `${PRIMARY}1A`,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Text style={{ color: PRIMARY, fontSize: 16 }}>⇅</Text>
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, marginBottom: 6 }}>To</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {TOKENS.map(t => {
                    const active = toToken === t
                    return (
                      <TouchableOpacity
                        key={t}
                        onPress={() => selectTo(t)}
                        style={{
                          flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
                          borderWidth: 1,
                          borderColor: active ? PRIMARY : 'rgba(255,255,255,0.12)',
                          backgroundColor: active ? PRIMARY : 'transparent',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '600', color: active ? '#000' : 'rgba(255,255,255,0.5)' }}>{t}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>
            </View>

            <Input
              label={`Amount (${fromToken})`}
              placeholder="0.00"
              value={amount}
              onChangeText={t => { setAmount(t); setQuote(null); setError('') }}
              keyboardType="decimal-pad"
              error={error}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: -8 }}>
              <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>
                Available: {inputBalance.toFixed(fromToken === 'SOL' ? 6 : 2)} {fromToken}
              </Text>
              <TouchableOpacity onPress={() => setAmount(String(inputBalance))}>
                <Text style={{ color: PRIMARY, fontSize: 12, fontWeight: '600' }}>MAX</Text>
              </TouchableOpacity>
            </View>

            <Button fullWidth isLoading={isLoading} onPress={handleGetQuote}>Get Quote</Button>
          </View>
        )}

        {/* ── Confirm Step ── */}
        {step === 'confirm' && quote && (
          <View style={{ gap: 16 }}>
            <TouchableOpacity onPress={() => setStep('form')} style={{ marginBottom: 4 }}>
              <Text style={{ color: PRIMARY, fontSize: 14 }}>← Back</Text>
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 4 }}>Confirm Swap</Text>

            <View style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 20, gap: 12 }}>
              <Row label="From" value={`${amount} ${fromToken}`} />
              <Row label="To (est.)" value={`${estimatedOut} ${toToken}`} />
              <Row label="Price Impact" value={`${Number(quote.priceImpactPct ?? 0).toFixed(3)}%`} />
              <Row label="Slippage" value="0.5%" />
            </View>

            {error ? <Text style={{ color: '#f87171', fontSize: 12 }}>{error}</Text> : null}
            <Button fullWidth isLoading={isLoading} onPress={handleSwap}>Swap Now</Button>
          </View>
        )}

        {/* ── Done Step ── */}
        {step === 'done' && (
          <View style={{ alignItems: 'center', gap: 20, marginTop: 60 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: `${PRIMARY}33`, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: PRIMARY, fontSize: 26, fontWeight: 'bold' }}>✓</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold' }}>Swapped!</Text>
            <TouchableOpacity onPress={() => Linking.openURL(`https://solscan.io/tx/${txSig}`)}>
              <Text style={{ color: PRIMARY, fontSize: 12, textDecorationLine: 'underline' }}>View on Solscan →</Text>
            </TouchableOpacity>
            <Button onPress={() => navigation.navigate('HomeMain')}>Back to Home</Button>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{label}</Text>
      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>{value}</Text>
    </View>
  )
}
