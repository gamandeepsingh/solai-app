import { View, Text, TouchableOpacity, Share } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import * as Clipboard from 'expo-clipboard'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '../../navigation/types'
import { useWallet } from '../../context/WalletContext'
import { useToast } from '../../components/ui/Toast'

type Props = NativeStackScreenProps<HomeStackParamList, 'Receive'>

export default function ReceiveScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const { account } = useWallet()
  const { toast } = useToast()
  const pk = account?.publicKey ?? ''

  return (
    <View className="flex-1 bg-black items-center" style={{ paddingTop: insets.top + 20, paddingHorizontal: 24 }}>
      <TouchableOpacity onPress={() => navigation.goBack()} className="self-start mb-6">
        <Text className="text-[#ABFF7A] text-sm">← Back</Text>
      </TouchableOpacity>
      <Text className="text-white text-2xl font-bold mb-8">Receive</Text>

      <View className="bg-white rounded-3xl p-5 mb-6">
        <QRCode value={pk || 'solana'} size={200} backgroundColor="white" color="black" />
      </View>

      <Text className="text-white/50 text-xs text-center font-mono mb-6 px-4">{pk}</Text>

      <View className="flex-row gap-3 w-full">
        <TouchableOpacity onPress={() => { Clipboard.setStringAsync(pk); toast('Address copied!', 'success') }}
          className="flex-1 bg-[#ABFF7A]/10 border border-[#ABFF7A]/20 rounded-2xl py-3 items-center">
          <Text className="text-[#ABFF7A] text-sm font-semibold">Copy</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Share.share({ message: pk, title: 'My Solana address' })}
          className="flex-1 border border-white/10 rounded-2xl py-3 items-center">
          <Text className="text-white/60 text-sm">Share</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
