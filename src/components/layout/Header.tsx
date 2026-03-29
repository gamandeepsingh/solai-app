import { useState } from 'react'
import { View, Text, TouchableOpacity, Image } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Clipboard from 'expo-clipboard'
import { Svg, Path, Polyline, Rect, Circle, Line } from 'react-native-svg'
import { useNavigation } from '@react-navigation/native'
import { useWallet } from '../../context/WalletContext'
import { useToast } from '../ui/Toast'
import WalletSwitcher from '../wallet/WalletSwitcher'

function WalletAvatar({ publicKey, size = 32 }: { publicKey: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden'}}>
      <Image
        source={{ uri: `https://api.dicebear.com/9.x/thumbs/png?seed=${publicKey}&size=${Math.round(size * 2)}` }}
        style={{ width: size, height: size }}
      />
    </View>
  )
}

function truncate(s: string) {
  return s ? `${s.slice(0, 4)}...${s.slice(-4)}` : ''
}

export default function Header() {
  const { account, network } = useWallet()
  const { toast } = useToast()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation<any>()
  const [showSwitcher, setShowSwitcher] = useState(false)

  async function copyAddress() {
    if (!account) return
    await Clipboard.setStringAsync(account.publicKey)
    toast('Address copied!', 'success')
  }

  return (
    <>
      <View style={{ paddingTop: insets.top + 8 }} className="flex-row items-center justify-between px-4 pb-3">
        <TouchableOpacity
          onPress={() => setShowSwitcher(true)}
          className="flex-row items-center"
          style={{ gap: 10 }}
          activeOpacity={0.75}
        >
          {account && <WalletAvatar publicKey={account.publicKey} />}
          <View>
            <View className="flex-row items-center" style={{ gap: 4 }}>
              <Text className="text-white text-sm font-semibold">{account?.name ?? 'SOLAI'}</Text>
              <Svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="6 9 12 15 18 9" />
              </Svg>
            </View>
            <View className="flex-row items-center" style={{ gap: 4 }}>
              <Text className="text-white/40 text-[10px]">{account ? truncate(account.publicKey) : 'Solana'}</Text>
              {account && (
                <TouchableOpacity onPress={copyAddress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x={9} y={9} width={13} height={13} rx={2} ry={2} />
                    <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </Svg>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </TouchableOpacity>

        <View className="flex-row items-center" style={{ gap: 4 }}>
          <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(171,255,122,0.3)' }}>
            <Text style={{ color: 'rgba(171,255,122,0.8)', fontSize: 10, fontWeight: '500', textTransform: 'capitalize' }}>{network}</Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.getParent()?.navigate('Settings')}
            style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
          >
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Line x1={4} y1={6} x2={20} y2={6} stroke="white" strokeWidth={2} />
              <Line x1={4} y1={12} x2={20} y2={12} stroke="white" strokeWidth={2} />
              <Line x1={4} y1={18} x2={20} y2={18} stroke="white" strokeWidth={2} />
              <Circle cx={8} cy={6} r={2} fill="white" stroke="white" strokeWidth={0} />
              <Circle cx={16} cy={12} r={2} fill="white" stroke="white" strokeWidth={0} />
              <Circle cx={8} cy={18} r={2} fill="white" stroke="white" strokeWidth={0} />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>

      <WalletSwitcher open={showSwitcher} onClose={() => setShowSwitcher(false)} />
    </>
  )
}
