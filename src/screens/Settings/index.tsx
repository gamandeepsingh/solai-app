import { useState, useEffect } from 'react'
import { View, Text, ScrollView, Switch, TouchableOpacity, Linking } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { SettingsStackParamList } from '../../navigation/types'
import { useWallet } from '../../context/WalletContext'
import { getSync, setSync } from '../../lib/storage'
import { useToast } from '../../components/ui/Toast'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Header from '../../components/layout/Header'

type Props = NativeStackScreenProps<SettingsStackParamList, 'SettingsMain'>

export default function SettingsScreen({ navigation }: Props) {
  const { network, setNetwork, lock, changePassword } = useWallet()
  const { toast } = useToast()

  const [apiKey, setApiKey] = useState('')
  const [savedApiKey, setSavedApiKey] = useState('')
  const [showApiModal, setShowApiModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [isSavingPassword, setIsSavingPassword] = useState(false)

  useEffect(() => {
    getSync('openrouterApiKey').then(k => { if (k) setSavedApiKey(k) })
  }, [])

  async function handleSaveApiKey() {
    await setSync('openrouterApiKey', apiKey.trim())
    setSavedApiKey(apiKey.trim())
    setShowApiModal(false)
    setApiKey('')
    toast('API key saved', 'success')
  }

  async function handleChangePassword() {
    if (!newPassword) return setPasswordError('New password is required')
    if (newPassword !== confirmPassword) return setPasswordError('Passwords do not match')
    if (newPassword.length < 6) return setPasswordError('Password must be at least 6 characters')
    setIsSavingPassword(true)
    try {
      await changePassword(currentPassword, newPassword)
      setShowPasswordModal(false)
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setPasswordError('')
      toast('Password changed', 'success')
    } catch (e: any) {
      setPasswordError(e?.message ?? 'Incorrect password')
    }
    setIsSavingPassword(false)
  }

  const maskedKey = savedApiKey ? `${savedApiKey.slice(0, 8)}${'•'.repeat(16)}` : null

  return (
    <View className="flex-1 bg-black">
      <Header />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48 }}>
        <Text className="text-white text-lg font-bold py-3">Settings</Text>

        {/* Network */}
        <Text className="text-white/40 text-xs mb-2 mt-2">Network</Text>
        <View className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-4 flex-row items-center justify-between">
          <View>
            <Text className="text-white text-sm font-semibold">Devnet</Text>
            <Text className="text-white/40 text-xs">Use testnet for development</Text>
          </View>
          <Switch
            value={network === 'devnet'}
            onValueChange={v => setNetwork(v ? 'devnet' : 'mainnet')}
            trackColor={{ false: '#333', true: '#ABFF7A' }}
            thumbColor={network === 'devnet' ? '#000' : '#888'}
          />
        </View>

        {/* AI */}
        <Text className="text-white/40 text-xs mb-2 mt-2">AI</Text>
        <TouchableOpacity onPress={() => { setApiKey(''); setShowApiModal(true) }} className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2">
          <Text className="text-white text-sm font-semibold">OpenRouter API Key</Text>
          <Text className="text-white/40 text-xs mt-0.5">{maskedKey ?? 'Not set — tap to add'}</Text>
        </TouchableOpacity>

        {/* Security */}
        <Text className="text-white/40 text-xs mb-2 mt-2">Security</Text>
        <TouchableOpacity onPress={() => { setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setPasswordError(''); setShowPasswordModal(true) }}
          className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2">
          <Text className="text-white text-sm font-semibold">Change Password</Text>
          <Text className="text-white/40 text-xs mt-0.5">Update your wallet unlock password</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={lock} className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-4">
          <Text className="text-white text-sm font-semibold">Lock Wallet</Text>
          <Text className="text-white/40 text-xs mt-0.5">Require password to access again</Text>
        </TouchableOpacity>

        {/* About */}
        <Text className="text-white/40 text-xs mb-2 mt-2">About</Text>
        <TouchableOpacity onPress={() => navigation.navigate('About')} className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-2">
          <Text className="text-white text-sm font-semibold">About SOLAI</Text>
          <Text className="text-white/40 text-xs mt-0.5">Version, terms & privacy</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => Linking.openURL('https://github.com/gamandeepsingh/solai/issues')}
          className="bg-white/5 border border-white/5 rounded-2xl p-4 mb-4">
          <Text className="text-white text-sm font-semibold">Report an Issue</Text>
          <Text className="text-white/40 text-xs mt-0.5">Open GitHub Issues</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal open={showApiModal} onClose={() => setShowApiModal(false)} title="OpenRouter API Key">
        <View className="gap-3">
          <Text className="text-white/50 text-xs">Get your key at openrouter.ai/keys</Text>
          <Input
            label="API Key"
            placeholder="sk-or-..."
            value={apiKey}
            onChangeText={setApiKey}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button onPress={handleSaveApiKey} fullWidth disabled={!apiKey.trim()}>Save Key</Button>
          {savedApiKey && (
            <TouchableOpacity onPress={async () => { await setSync('openrouterApiKey', ''); setSavedApiKey(''); setShowApiModal(false); toast('API key removed', 'info') }}>
              <Text className="text-red-400 text-xs text-center">Remove key</Text>
            </TouchableOpacity>
          )}
        </View>
      </Modal>

      <Modal open={showPasswordModal} onClose={() => setShowPasswordModal(false)} title="Change Password">
        <View className="gap-3">
          <Input label="Current Password" placeholder="••••••••" value={currentPassword} onChangeText={t => { setCurrentPassword(t); setPasswordError('') }} secureTextEntry />
          <Input label="New Password" placeholder="••••••••" value={newPassword} onChangeText={t => { setNewPassword(t); setPasswordError('') }} secureTextEntry />
          <Input label="Confirm New Password" placeholder="••••••••" value={confirmPassword} onChangeText={t => { setConfirmPassword(t); setPasswordError('') }} secureTextEntry error={passwordError} />
          <Button onPress={handleChangePassword} isLoading={isSavingPassword} fullWidth>Change Password</Button>
        </View>
      </Modal>
    </View>
  )
}
