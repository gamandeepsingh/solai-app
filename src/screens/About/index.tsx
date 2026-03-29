import { View, Text, ScrollView, TouchableOpacity, Linking } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function AboutScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()

  return (
    <View className="flex-1 bg-black">
      <View style={{ paddingTop: insets.top + 20 }} className="px-4 pb-3 flex-row items-center gap-3">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text className="text-[#ABFF7A] text-sm">← Back</Text>
        </TouchableOpacity>
        <Text className="text-white text-lg font-bold">About</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}>
        <View className="items-center py-8">
          <View className="w-16 h-16 rounded-2xl bg-[#ABFF7A] items-center justify-center mb-4">
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#000' }}>S</Text>
          </View>
          <Text className="text-white text-2xl font-bold">SOLAI Wallet</Text>
          <Text className="text-white/40 text-sm mt-1">Version 1.0.0</Text>
        </View>

        <View className="gap-2 mb-6">
          <Text className="text-white/40 text-xs mb-1">Description</Text>
          <View className="bg-white/5 border border-white/5 rounded-2xl p-4">
            <Text className="text-white/70 text-sm leading-5">
              SOLAI is a self-custodial Solana wallet with an AI assistant. Your keys never leave your device — send, swap, and manage your crypto through natural language.
            </Text>
          </View>
        </View>

        <Text className="text-white/40 text-xs mb-2">Legal</Text>
        <TouchableOpacity onPress={() => Linking.openURL('https://solai.gamandeep.xyz/terms')}
          className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2 flex-row items-center justify-between">
          <Text className="text-white text-sm">Terms of Service</Text>
          <Text className="text-white/30 text-xs">→</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Linking.openURL('https://solai.gamandeep.xyz/privacy')}
          className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2 flex-row items-center justify-between">
          <Text className="text-white text-sm">Privacy Policy</Text>
          <Text className="text-white/30 text-xs">→</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Linking.openURL('https://github.com/gamandeepsingh/solai')}
          className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-6 flex-row items-center justify-between">
          <Text className="text-white text-sm">Open Source on GitHub</Text>
          <Text className="text-white/30 text-xs">→</Text>
        </TouchableOpacity>

        <Text className="text-white/20 text-xs text-center">Copyright © 2025 Gamandeep{'\n'}Released under the MIT License</Text>
      </ScrollView>
    </View>
  )
}
