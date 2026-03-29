import { useState, useMemo } from 'react'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { OnboardingStackParamList } from '../../navigation/types'
import { useWallet } from '../../context/WalletContext'

type Props = NativeStackScreenProps<OnboardingStackParamList, 'MnemonicConfirm'>

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5)
}

export default function MnemonicConfirmScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { importWallet } = useWallet()
  const { mnemonic, password } = route.params
  const words = useMemo(() => mnemonic.split(' '), [mnemonic])

  const indices = useMemo(
    () => shuffle([0,1,2,3,4,5,6,7,8,9,10,11]).slice(0,3).sort((a,b) => a-b),
    []
  )
  const options = useMemo(
    () => indices.map(i => shuffle([words[i], ...shuffle(words.filter((_,j) => j !== i)).slice(0,2)])),
    [indices, words]
  )

  const [selected, setSelected] = useState<(string|null)[]>(indices.map(() => null))
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleVerify() {
    const correct = indices.every((wordIdx, qi) => selected[qi] === words[wordIdx])
    if (!correct) { setError('Incorrect — try again'); return }
    setError('')
    setIsLoading(true)
    await new Promise(r => setTimeout(r, 50))
    try {
      await importWallet(mnemonic, password)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create wallet')
      setIsLoading(false)
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-black"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity onPress={() => navigation.goBack()} className="mb-6">
        <Text className="text-[#ABFF7A] text-sm">← Back</Text>
      </TouchableOpacity>
      <Text className="text-white text-2xl font-bold mb-1">Verify Phrase</Text>
      <Text className="text-white/40 text-sm mb-8">Select the correct word for each position</Text>

      <View style={{ gap: 20, marginBottom: 24 }}>
        {indices.map((wordIdx, qi) => (
          <View key={qi}>
            <Text className="text-white/40 text-xs mb-2">Word #{wordIdx + 1}</Text>
            <View className="flex-row" style={{ gap: 8 }}>
              {options[qi].map(option => {
                const isSelected = selected[qi] === option
                return (
                  <TouchableOpacity
                    key={option}
                    onPress={() => { setSelected(prev => { const n=[...prev]; n[qi]=option; return n }); setError('') }}
                    activeOpacity={0.75}
                    className="flex-1 py-3 rounded-2xl items-center border"
                    style={{
                      backgroundColor: isSelected ? '#ABFF7A' : 'rgba(255,255,255,0.05)',
                      borderColor: isSelected ? '#ABFF7A' : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <Text style={{ color: isSelected ? '#000' : '#fff', fontSize: 13, fontWeight: '600' }}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        ))}
      </View>

      {error ? <Text className="text-red-400 text-xs text-center mb-4">{error}</Text> : null}

      <TouchableOpacity
        onPress={handleVerify}
        activeOpacity={0.8}
        disabled={selected.some(s => s === null) || isLoading}
        className="w-full rounded-2xl py-4 items-center"
        style={{
          backgroundColor: '#ABFF7A',
          opacity: selected.some(s => s === null) || isLoading ? 0.4 : 1,
        }}
      >
        {isLoading
          ? <ActivityIndicator size="small" color="#000" />
          : <Text style={{ color: '#000', fontWeight: '700', fontSize: 16 }}>Confirm & Create Wallet</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  )
}
