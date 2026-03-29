import { useState, useRef, useEffect } from 'react'
import { View, Text, TouchableOpacity, KeyboardAvoidingView, ScrollView, Platform, Animated, Easing, Image } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Svg, Defs, ClipPath, Circle, Rect, Path } from 'react-native-svg'
import { useWallet } from '../context/WalletContext'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import { validateMnemonic } from '../lib/wallet'

const AnimatedRect = Animated.createAnimatedComponent(Rect)

function CuteCreature({ isTyping }: { isTyping: boolean }) {
  const bobAnim = useRef(new Animated.Value(0)).current
  const eyeAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bobAnim, { toValue: -4, duration: 1500, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(bobAnim, { toValue: 0, duration: 1500, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start()
  }, [])

  useEffect(() => {
    Animated.timing(eyeAnim, {
      toValue: isTyping ? 11 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start()
  }, [isTyping])

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 128, height: 128, borderRadius: 64, backgroundColor: 'rgba(171,255,122,0.1)' }} />
      <Animated.View style={{ width: 128, height: 128, transform: [{ translateY: bobAnim }] }}>
        <Image
          source={require('../../assets/octopus.png')}
          style={{ width: 128, height: 128 }}
          resizeMode="contain"
        />
        <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={128} height={128} viewBox="0 0 128 128">
          <Defs>
            <ClipPath id="clipEyeL">
              <Circle cx={46} cy={54} r={9} />
            </ClipPath>
            <ClipPath id="clipEyeR">
              <Circle cx={76} cy={54} r={9} />
            </ClipPath>
          </Defs>

          <Circle cx={46} cy={54} r={9} fill="white" />
          <Circle cx={46} cy={52} r={4.5} fill="#111" />
          <Circle cx={44} cy={49.5} r={1.8} fill="white" opacity={0.9} />
          <AnimatedRect x={37} y={45} width={18} fill="#ABFF7A" clipPath="url(#clipEyeL)" height={eyeAnim} />

          <Circle cx={76} cy={54} r={9} fill="white" />
          <Circle cx={76} cy={52} r={4.5} fill="#111" />
          <Circle cx={74} cy={49.5} r={1.8} fill="white" opacity={0.9} />
          <AnimatedRect x={67} y={45} width={18} fill="#ABFF7A" clipPath="url(#clipEyeR)" height={eyeAnim} />

          <Path
            d={isTyping ? 'M 50 69 Q 61 69 72 69' : 'M 50 68 Q 61 76 72 68'}
            stroke="#333"
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  )
}

export default function LockScreen() {
  const insets = useSafeAreaInsets()
  const { unlock, changePasswordFromMnemonic, account } = useWallet()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [mnemonic, setMnemonic] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [forgotError, setForgotError] = useState('')

  const isTyping = password.length > 0

  async function handleUnlock() {
    if (!password) return
    setIsLoading(true)
    setError('')
    try {
      await unlock(password)
    } catch {
      setError('Incorrect password')
    }
    setIsLoading(false)
  }

  async function handleReset() {
    const normalized = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ')
    if (!validateMnemonic(normalized)) return setForgotError('Invalid recovery phrase — check all 12 words')
    if (newPw.length < 8) return setForgotError('Password must be at least 8 characters')
    if (newPw !== confirmPw) return setForgotError('Passwords do not match')
    setIsLoading(true)
    try {
      await changePasswordFromMnemonic(normalized, newPw)
    } catch (e: any) {
      setForgotError(e?.message ?? 'Failed')
    }
    setIsLoading(false)
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-black" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 40, paddingHorizontal: 24, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: 'center', gap: 16, maxWidth: 280, alignSelf: 'center', width: '100%' }}>
          <Image source={require('../../assets/solai-icon.png')} style={{ width: 32, height: 32 }} resizeMode="contain" />
          {!showForgot ? (
            <>
              <CuteCreature isTyping={isTyping} />
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text className="text-white font-semibold text-lg tracking-tight">{account?.name ?? 'SOLAI'}</Text>
                <Text className="text-white/40 text-xs">Enter password to unlock</Text>
              </View>
              <View style={{ width: '100%', gap: 12 }}>
                <Input
                  label="Password"
                  placeholder="Password"
                  value={password}
                  onChangeText={t => { setPassword(t); setError('') }}
                  secureTextEntry
                  error={error}
                  onSubmitEditing={handleUnlock}
                  returnKeyType="done"
                />
                <Button onPress={handleUnlock} isLoading={isLoading} fullWidth>Unlock</Button>
              </View>
              <TouchableOpacity onPress={() => setShowForgot(true)}>
                <Text className="text-white/40 text-xs">Forgot password?</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text className="text-white font-semibold text-lg">Reset Password</Text>
                <Text className="text-white/40 text-xs text-center">Enter your recovery phrase to set a new password</Text>
              </View>
              <View style={{ width: '100%', gap: 12 }}>
                <Input
                  label="Recovery Phrase"
                  placeholder="Enter your 12 words..."
                  value={mnemonic}
                  onChangeText={t => { setMnemonic(t); setForgotError('') }}
                  multiline
                  numberOfLines={3}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Input label="New Password" placeholder="At least 8 characters" value={newPw} onChangeText={t => { setNewPw(t); setForgotError('') }} secureTextEntry />
                <Input label="Confirm Password" placeholder="Repeat new password" value={confirmPw} onChangeText={t => { setConfirmPw(t); setForgotError('') }} secureTextEntry error={forgotError} />
                <Button onPress={handleReset} isLoading={isLoading} fullWidth>Reset Password</Button>
              </View>
              <TouchableOpacity onPress={() => { setShowForgot(false); setForgotError('') }}>
                <Text className="text-white/40 text-xs">Back to unlock</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
