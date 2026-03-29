import { View, Text, TouchableOpacity, Image } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { OnboardingStackParamList } from '../../navigation/types'

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Welcome'>

export default function WelcomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  return (
    <View className="flex-1 bg-black items-center justify-between px-6" style={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 }}>
      <View className="items-center gap-4">
        <View className="w-20 h-20 rounded-3xl bg-[#ABFF7A]/10 border border-[#ABFF7A]/30 items-center justify-center">
          <Text style={{ fontSize: 36 }}>🟢</Text>
        </View>
        <Text className="text-white text-3xl font-bold tracking-tight">SOLAI</Text>
        <Text className="text-white/40 text-sm text-center">Your AI-first Solana wallet</Text>
      </View>

      <View className="w-full gap-3">
        <Text className="text-white/30 text-xs text-center mb-2">Non-custodial · Your keys, your crypto</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('CreateWallet')}
          activeOpacity={0.8}
          className="w-full bg-[#ABFF7A] rounded-2xl py-4 items-center"
        >
          <Text style={{ color: '#000', fontWeight: '700', fontSize: 16 }}>Create New Wallet</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate('ImportWallet')}
          activeOpacity={0.8}
          className="w-full border border-white/20 rounded-2xl py-4 items-center"
        >
          <Text className="text-white font-semibold text-base">Import with Recovery Phrase</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
