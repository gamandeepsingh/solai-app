import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { OnboardingStackParamList } from '../../navigation/types'
import { generateMnemonic } from '../../lib/wallet'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

type Props = NativeStackScreenProps<OnboardingStackParamList, 'CreateWallet'>

export default function CreateWalletScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState<'password' | 'mnemonic'>('password')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [mnemonic, setMnemonic] = useState('')
  const [error, setError] = useState('')

  function handleGenerate() {
    if (password.length < 8) return setError('Password must be at least 8 characters')
    if (password !== confirm) return setError('Passwords do not match')
    setError('')
    setMnemonic(generateMnemonic())
    setStep('mnemonic')
  }

  if (step === 'mnemonic') {
    const words = mnemonic.split(' ')
    return (
      <ScrollView
        className="flex-1 bg-black"
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 48 }}
      >
        <TouchableOpacity onPress={() => setStep('password')} className="mb-6">
          <Text className="text-[#ABFF7A] text-sm">← Back</Text>
        </TouchableOpacity>
        <Text className="text-white text-2xl font-bold mb-1">Secret Phrase</Text>
        <Text className="text-white/40 text-sm mb-6">Write these 12 words down safely. Never share them.</Text>

        <View className="bg-white/5 border border-[#ABFF7A]/20 rounded-3xl p-4 mb-4">
          <View className="flex-row flex-wrap" style={{ gap: 8 }}>
            {words.map((word, i) => (
              <View
                key={i}
                className="bg-white/10 border border-white/5 rounded-xl px-3 py-2 flex-row items-center"
                style={{ gap: 6 }}
              >
                <Text className="text-white/30 text-[10px]" style={{ width: 14 }}>{i + 1}.</Text>
                <Text className="text-white text-sm font-semibold">{word}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4 mb-8">
          <Text className="text-yellow-400 text-xs font-semibold mb-1">⚠ Keep this safe</Text>
          <Text className="text-yellow-400/70 text-xs">Never enter this phrase on any website. SOLAI will never ask for it.</Text>
        </View>

        <Button
          fullWidth
          onPress={() => navigation.navigate('MnemonicConfirm', { mnemonic, password })}
        >
          I've Written It Down
        </Button>
      </ScrollView>
    )
  }

  const strengthBars = [1, 2, 3, 4]

  return (
    <ScrollView
      className="flex-1 bg-black"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity onPress={() => navigation.goBack()} className="mb-6">
        <Text className="text-[#ABFF7A] text-sm">← Back</Text>
      </TouchableOpacity>
      <Text className="text-white text-2xl font-bold mb-1">Create Wallet</Text>
      <Text className="text-white/40 text-sm mb-8">Set a strong password to protect your wallet</Text>

      <View style={{ gap: 12, marginBottom: 8 }}>
        <Input
          label="Password"
          placeholder="Min 8 characters"
          value={password}
          onChangeText={t => { setPassword(t); setError('') }}
          secureTextEntry
          autoComplete="new-password"
        />
        <Input
          label="Confirm Password"
          placeholder="Repeat password"
          value={confirm}
          onChangeText={t => { setConfirm(t); setError('') }}
          secureTextEntry
          error={error}
        />
      </View>

      {password.length > 0 && (
        <View className="flex-row mb-6" style={{ gap: 4 }}>
          {strengthBars.map(n => (
            <View
              key={n}
              className={`flex-1 rounded-full`}
              style={{
                height: 4,
                backgroundColor: password.length >= n * 3 ? '#ABFF7A' : 'rgba(255,255,255,0.1)',
              }}
            />
          ))}
        </View>
      )}

      <Button fullWidth onPress={handleGenerate}>
        Generate Seed Phrase
      </Button>
    </ScrollView>
  )
}
