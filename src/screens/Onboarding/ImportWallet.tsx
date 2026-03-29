import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { OnboardingStackParamList } from '../../navigation/types'
import { useWallet } from '../../context/WalletContext'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { validateMnemonic } from '../../lib/wallet'

type Props = NativeStackScreenProps<OnboardingStackParamList, 'ImportWallet'>

export default function ImportWalletScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const { importWallet } = useWallet()
  const [mnemonic, setMnemonic] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleImport() {
    const normalized = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ')
    if (!validateMnemonic(normalized)) return setError('Invalid recovery phrase — check all 12 words')
    if (password.length < 8) return setError('Password must be at least 8 characters')
    if (password !== confirm) return setError('Passwords do not match')
    setIsLoading(true)
    try {
      await importWallet(normalized, password)
    } catch (e: any) {
      setError(e?.message ?? 'Import failed')
      setIsLoading(false)
    }
  }

  return (
    <ScrollView className="flex-1 bg-black" contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={() => navigation.goBack()} className="mb-6">
        <Text className="text-[#ABFF7A] text-sm">← Back</Text>
      </TouchableOpacity>
      <Text className="text-white text-2xl font-bold mb-1">Import Wallet</Text>
      <Text className="text-white/40 text-sm mb-8">Enter your 12-word recovery phrase</Text>

      <View className="gap-4">
        <Input
          label="Recovery Phrase"
          placeholder="word1 word2 word3 ..."
          value={mnemonic}
          onChangeText={t => { setMnemonic(t); setError('') }}
          multiline
          numberOfLines={3}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Input label="New Password" placeholder="At least 8 characters" value={password} onChangeText={t => { setPassword(t); setError('') }} secureTextEntry />
        <Input label="Confirm Password" placeholder="Repeat password" value={confirm} onChangeText={t => { setConfirm(t); setError('') }} secureTextEntry error={error} />
        <Button onPress={handleImport} isLoading={isLoading} fullWidth>Import Wallet</Button>
      </View>
    </ScrollView>
  )
}
