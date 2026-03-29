import { useState } from 'react'
import { View, Text, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Modal, Linking } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '../../navigation/types'
import { useWallet } from '../../context/WalletContext'
import { useBalance } from '../../hooks/useBalance'
import { useToast } from '../../components/ui/Toast'
import { sendSol, sendUsdc, sendUsdt, isValidSolanaAddress } from '../../lib/solana'
import { logTx } from '../../lib/history'
import { useContacts } from '../../hooks/useContacts'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

type Props = NativeStackScreenProps<HomeStackParamList, 'Send'>
type Step = 'address' | 'amount' | 'confirm' | 'done'

const PRIMARY = '#ABFF7A'

export default function SendScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { keypair, network } = useWallet()
  const { balances, refresh } = useBalance()
  const { contacts } = useContacts()
  const { toast } = useToast()

  const prefilled = route.params?.recipient
  const [step, setStep] = useState<Step>(prefilled ? 'amount' : 'address')
  const [recipient, setRecipient] = useState(prefilled ?? '')
  const [amount, setAmount] = useState('')
  const [token, setToken] = useState<'SOL' | 'USDC' | 'USDT'>(route.params?.token as any ?? 'SOL')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [txSig, setTxSig] = useState('')
  const [showContacts, setShowContacts] = useState(false)
  const [contactSearch, setContactSearch] = useState('')

  const SOL_RESERVE = 0.00095
  const balance = balances.find(b => b.meta.symbol === token)
  const maxSendable = token === 'SOL' ? Math.max(0, (balance?.amount ?? 0) - SOL_RESERVE) : (balance?.amount ?? 0)
  const tokenDecimals = token === 'SOL' ? 6 : 2

  const contact = contacts.find(c => c.name.toLowerCase() === recipient.toLowerCase())
  const resolvedAddress = contact ? contact.address : recipient

  const filteredContacts = contactSearch.trim()
    ? contacts.filter(c =>
        c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
        c.address.toLowerCase().includes(contactSearch.toLowerCase())
      )
    : contacts

  function goAmount() {
    if (!isValidSolanaAddress(resolvedAddress)) return setError('Invalid Solana address or contact name')
    setError('')
    setStep('amount')
  }

  function goConfirm() {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) return setError('Enter a valid amount')
    if (amt > maxSendable) return setError(
      token === 'SOL'
        ? `Max sendable: ${maxSendable.toFixed(6)} SOL (fee reserved)`
        : 'Insufficient balance'
    )
    setError('')
    setStep('confirm')
  }

  async function handleSend() {
    if (!keypair) return setError('Wallet locked')
    setIsLoading(true)
    try {
      const amt = parseFloat(amount)
      const sig = token === 'SOL'
        ? await sendSol(keypair, resolvedAddress, amt, network)
        : token === 'USDT'
          ? await sendUsdt(keypair, resolvedAddress, amt, network)
          : await sendUsdc(keypair, resolvedAddress, amt, network)
      await logTx({ sig, type: 'send', timestamp: Date.now(), amount: amt, token, toOrFrom: resolvedAddress, status: 'success' })
      setTxSig(sig)
      setStep('done')
      refresh()
    } catch (e: any) {
      setError(e?.message ?? 'Send failed')
    }
    setIsLoading(false)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#000' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Address Step ── */}
        {step === 'address' && (
          <View style={{ gap: 16 }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 4 }}>
              <Text style={{ color: PRIMARY, fontSize: 14 }}>← Back</Text>
            </TouchableOpacity>

            <View>
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 4 }}>Send</Text>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>Enter recipient address</Text>
            </View>

            <Input
              label="Recipient Address"
              placeholder="Solana wallet address"
              value={recipient}
              onChangeText={t => { setRecipient(t); setError('') }}
              autoCapitalize="none"
              error={error}
            />
            {contact && (
              <Text style={{ color: PRIMARY, fontSize: 12, marginTop: -8 }}>
                → {contact.address.slice(0, 8)}…{contact.address.slice(-8)}
              </Text>
            )}

            <TouchableOpacity
              onPress={() => { setContactSearch(''); setShowContacts(true) }}
              style={{
                flexDirection: 'row', alignItems: 'center',
                borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
                borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12,
              }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, flex: 1 }}>Select from saved contacts</Text>
              <Text style={{ color: PRIMARY, fontSize: 18 }}>›</Text>
            </TouchableOpacity>

            {/* Token selector */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['SOL', 'USDC', 'USDT'] as const).map(t => {
                const active = token === t
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setToken(t)}
                    style={{
                      flex: 1, paddingVertical: 10, borderRadius: 20, alignItems: 'center',
                      borderWidth: 1,
                      borderColor: active ? PRIMARY : 'rgba(255,255,255,0.12)',
                      backgroundColor: active ? PRIMARY : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#000' : 'rgba(255,255,255,0.5)' }}>{t}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <Button fullWidth onPress={goAmount}>Continue</Button>
          </View>
        )}

        {/* ── Amount Step ── */}
        {step === 'amount' && (
          <View style={{ gap: 16 }}>
            <TouchableOpacity onPress={() => setStep('address')} style={{ marginBottom: 4 }}>
              <Text style={{ color: PRIMARY, fontSize: 14 }}>← Back</Text>
            </TouchableOpacity>

            <View>
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 4 }}>Amount</Text>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                Available: {maxSendable.toFixed(tokenDecimals)} {token}{token === 'SOL' ? ' (after fee)' : ''}
              </Text>
            </View>

            <Input
              label={`Amount (${token})`}
              placeholder="0.00"
              value={amount}
              onChangeText={t => { setAmount(t); setError('') }}
              keyboardType="decimal-pad"
              error={error}
            />
            <TouchableOpacity onPress={() => setAmount(maxSendable.toFixed(tokenDecimals))} style={{ alignSelf: 'flex-end', marginTop: -8 }}>
              <Text style={{ color: PRIMARY, fontSize: 12, fontWeight: '600' }}>MAX</Text>
            </TouchableOpacity>

            <Button fullWidth onPress={goConfirm}>Review</Button>
          </View>
        )}

        {/* ── Confirm Step ── */}
        {step === 'confirm' && (
          <View style={{ gap: 16 }}>
            <TouchableOpacity onPress={() => setStep('amount')} style={{ marginBottom: 4 }}>
              <Text style={{ color: PRIMARY, fontSize: 14 }}>← Back</Text>
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 4 }}>Confirm Send</Text>

            <View style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, padding: 20, gap: 12 }}>
              <Row label="Token" value={token} />
              <Row label="Amount" value={`${amount} ${token}`} />
              <Row label="To" value={`${resolvedAddress.slice(0, 8)}…${resolvedAddress.slice(-8)}`} />
              {contact && <Row label="Contact" value={contact.name} />}
            </View>

            {error ? <Text style={{ color: '#f87171', fontSize: 12 }}>{error}</Text> : null}
            <Button fullWidth isLoading={isLoading} onPress={handleSend}>Send Now</Button>
          </View>
        )}

        {/* ── Done Step ── */}
        {step === 'done' && (
          <View style={{ alignItems: 'center', gap: 20, marginTop: 60 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: `${PRIMARY}33`, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: PRIMARY, fontSize: 26, fontWeight: 'bold' }}>✓</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold' }}>Sent!</Text>
            <TouchableOpacity onPress={() => Linking.openURL(`https://solscan.io/tx/${txSig}`)}>
              <Text style={{ color: PRIMARY, fontSize: 12, textDecorationLine: 'underline' }}>View on Solscan →</Text>
            </TouchableOpacity>
            <Button onPress={() => navigation.navigate('HomeMain')}>Back to Home</Button>
          </View>
        )}
      </ScrollView>

      {/* ── Contacts Modal ── */}
      <Modal visible={showContacts} animationType="slide" transparent onRequestClose={() => setShowContacts(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setShowContacts(false)} />
          <View style={{ backgroundColor: '#111', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '65%' }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 16 }}>Saved Contacts</Text>

            {/* Search */}
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 8,
              backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14,
              paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16,
            }}>
              <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>🔍</Text>
              <TextInput
                value={contactSearch}
                onChangeText={setContactSearch}
                placeholder="Search by name or address"
                placeholderTextColor="rgba(255,255,255,0.25)"
                autoCapitalize="none"
                style={{ flex: 1, color: '#fff', fontSize: 14 }}
              />
            </View>

            {filteredContacts.length === 0 ? (
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>
                {contacts.length === 0 ? 'No contacts saved yet.' : 'No contacts match your search.'}
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {filteredContacts.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => { setRecipient(item.address); setError(''); setShowContacts(false) }}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 12,
                      paddingVertical: 12,
                      borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
                    }}
                  >
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: `${PRIMARY}26`, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: PRIMARY, fontSize: 14, fontWeight: 'bold' }}>{item.name[0].toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>{item.name}</Text>
                      <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{item.address.slice(0, 8)}…{item.address.slice(-8)}</Text>
                    </View>
                    <Text style={{ color: PRIMARY, fontSize: 18 }}>›</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
