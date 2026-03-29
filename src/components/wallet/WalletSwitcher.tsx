import { useState } from 'react'
import { View, Text, Modal, TouchableOpacity, ScrollView, TextInput, Image, ActivityIndicator } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Svg, Path, Polyline, Line } from 'react-native-svg'
import { useWallet } from '../../context/WalletContext'
import { useToast } from '../ui/Toast'
import { validateMnemonic, generateMnemonic } from '../../lib/wallet'
import type { WalletEntry } from '../../types/wallet'

type ViewType = 'list' | 'create' | 'import' | 'mnemonic'

interface Props {
  open: boolean
  onClose: () => void
}

function WalletAvatar({ publicKey, size = 36 }: { publicKey: string; size?: number }) {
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
  return s ? `${s.slice(0, 6)}...${s.slice(-6)}` : ''
}

export default function WalletSwitcher({ open, onClose }: Props) {
  const { accounts, activeId, addWallet, switchWallet, renameWallet, removeWallet } = useWallet()
  const { toast } = useToast()
  const [view, setView] = useState<ViewType>('list')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [removeConfirmId, setRemoveConfirmId] = useState<string | null>(null)
  const [addName, setAddName] = useState('')
  const [addPassword, setAddPassword] = useState('')
  const [addMnemonic, setAddMnemonic] = useState('')
  const [addError, setAddError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createdMnemonic, setCreatedMnemonic] = useState('')
  const [copiedMnemonic, setCopiedMnemonic] = useState(false)

  function resetAndClose() {
    setView('list'); setAddError(''); setAddName(''); setAddPassword(''); setAddMnemonic('')
    setEditingId(null); setRemoveConfirmId(null)
    onClose()
  }

  async function handleSwitch(wallet: WalletEntry) {
    if (wallet.id === activeId) { resetAndClose(); return }
    await switchWallet(wallet.id)
    resetAndClose()
  }

  async function handleRename(id: string) {
    if (!editName.trim()) return
    await renameWallet(id, editName.trim())
    setEditingId(null)
    toast('Wallet renamed', 'success')
  }

  async function handleRemove(id: string) {
    try {
      await removeWallet(id)
      setRemoveConfirmId(null)
      toast('Wallet removed', 'success')
    } catch (e: any) {
      toast(e.message, 'error')
      setRemoveConfirmId(null)
    }
  }

  function startCreate() {
    setAddName(`Wallet ${accounts.length + 1}`)
    setAddPassword(''); setAddError('')
    setView('create')
  }

  function startImport() {
    setAddName(`Wallet ${accounts.length + 1}`)
    setAddPassword(''); setAddMnemonic(''); setAddError('')
    setView('import')
  }

  async function handleCreate() {
    if (!addName.trim()) { setAddError('Enter a wallet name'); return }
    if (!addPassword) { setAddError('Enter your current password'); return }
    setIsSubmitting(true); setAddError('')
    try {
      const mnemonic = await addWallet({ method: 'create', name: addName.trim(), password: addPassword })
      setCreatedMnemonic(mnemonic)
      setView('mnemonic')
    } catch (e: any) {
      setAddError(e.message?.includes('decrypt') || e.message?.includes('password') ? 'Incorrect password' : (e.message ?? 'Failed'))
    } finally { setIsSubmitting(false) }
  }

  async function handleImport() {
    if (!addName.trim()) { setAddError('Enter a wallet name'); return }
    const words = addMnemonic.trim().split(/\s+/)
    if (words.length !== 12) { setAddError('Seed phrase must be 12 words'); return }
    if (!validateMnemonic(addMnemonic.trim())) { setAddError('Invalid seed phrase'); return }
    if (!addPassword) { setAddError('Enter your current password'); return }
    setIsSubmitting(true); setAddError('')
    try {
      await addWallet({ method: 'import', name: addName.trim(), password: addPassword, mnemonic: addMnemonic.trim() })
      toast('Wallet imported!', 'success')
      resetAndClose()
    } catch (e: any) {
      setAddError(e.message?.includes('decrypt') || e.message?.includes('password') ? 'Incorrect password' : (e.message ?? 'Failed'))
    } finally { setIsSubmitting(false) }
  }

  async function copyMnemonic() {
    await Clipboard.setStringAsync(createdMnemonic)
    setCopiedMnemonic(true)
    setTimeout(() => setCopiedMnemonic(false), 2000)
  }

  const titleMap: Record<ViewType, string> = {
    list: 'My Wallets', create: 'Create Wallet', import: 'Import Wallet', mnemonic: 'Save Seed Phrase'
  }

  return (
    <Modal visible={open} animationType="slide" onRequestClose={resetAndClose}>
      <View className="flex-1 bg-black">
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 pt-12 pb-3 border-b border-white/5">
          {view !== 'list' ? (
            <TouchableOpacity onPress={() => { setView('list'); setAddError('') }} className="w-8 h-8 rounded-full items-center justify-center">
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M15 18l-6-6 6-6" />
              </Svg>
            </TouchableOpacity>
          ) : <View style={{ width: 32 }} />}
          <Text className="text-white text-sm font-semibold">{titleMap[view]}</Text>
          <TouchableOpacity onPress={resetAndClose} className="w-8 h-8 rounded-full items-center justify-center opacity-60">
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Line x1={18} y1={6} x2={6} y2={18} /><Line x1={6} y1={6} x2={18} y2={18} />
            </Svg>
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
          {/* LIST */}
          {view === 'list' && (
            <View className="p-3" style={{ gap: 4 }}>
              {accounts.map(wallet => (
                <View key={wallet.id} className={`rounded-2xl border ${wallet.id === activeId ? 'border-[#ABFF7A]/40 bg-[#ABFF7A]/5' : 'border-white/5 bg-white/5'}`}>
                  {editingId === wallet.id ? (
                    <View className="flex-row items-center px-3 py-3" style={{ gap: 8 }}>
                      <WalletAvatar publicKey={wallet.keystore.publicKey} size={32} />
                      <TextInput
                        className="flex-1 text-white text-sm border-b border-[#ABFF7A] pb-0.5"
                        value={editName}
                        onChangeText={setEditName}
                        autoFocus
                        onSubmitEditing={() => handleRename(wallet.id)}
                        style={{ fontFamily: 'Outfit_400Regular' }}
                      />
                      <TouchableOpacity onPress={() => handleRename(wallet.id)} className="px-2 py-1 rounded-lg bg-[#ABFF7A]/10">
                        <Text className="text-[#ABFF7A] text-[10px] font-semibold">Save</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setEditingId(null)}>
                        <Text className="text-white/40 text-[10px] px-1">✕</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity className="flex-row items-center px-3 py-3" style={{ gap: 12 }} onPress={() => handleSwitch(wallet)}>
                      <WalletAvatar publicKey={wallet.keystore.publicKey} size={36} />
                      <View className="flex-1 min-w-0">
                        <Text className="text-white text-sm font-semibold" numberOfLines={1}>{wallet.name}</Text>
                        <Text className="text-white/40 text-[10px]" style={{ fontFamily: 'Outfit_400Regular' }}>{truncate(wallet.keystore.publicKey)}</Text>
                      </View>
                      {wallet.id === activeId && (
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ABFF7A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                          <Polyline points="20 6 9 17 4 12" />
                        </Svg>
                      )}
                      <TouchableOpacity onPress={() => { setEditingId(wallet.id); setEditName(wallet.name) }} className="w-7 h-7 rounded-full items-center justify-center opacity-40">
                        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </Svg>
                      </TouchableOpacity>
                      {accounts.length > 1 && (
                        <TouchableOpacity onPress={() => setRemoveConfirmId(wallet.id)} className="w-7 h-7 rounded-full items-center justify-center opacity-30">
                          <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <Polyline points="3 6 5 6 21 6" />
                            <Path d="M19 6l-1 14H6L5 6" />
                            <Path d="M10 11v6M14 11v6M9 6V4h6v2" />
                          </Svg>
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              ))}

              <View style={{ gap: 8, marginTop: 8 }}>
                <TouchableOpacity onPress={startCreate} className="flex-row items-center px-4 py-3 rounded-2xl border border-white/5 bg-white/5" style={{ gap: 12 }}>
                  <View className="w-8 h-8 rounded-full bg-[#ABFF7A]/10 items-center justify-center">
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ABFF7A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <Line x1={12} y1={5} x2={12} y2={19} /><Line x1={5} y1={12} x2={19} y2={12} />
                    </Svg>
                  </View>
                  <Text className="text-white text-sm font-medium">Create New Wallet</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={startImport} className="flex-row items-center px-4 py-3 rounded-2xl border border-white/5 bg-white/5" style={{ gap: 12 }}>
                  <View className="w-8 h-8 rounded-full bg-[#ABFF7A]/10 items-center justify-center">
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ABFF7A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <Polyline points="7 10 12 15 17 10" />
                      <Line x1={12} y1={15} x2={12} y2={3} />
                    </Svg>
                  </View>
                  <Text className="text-white text-sm font-medium">Import Wallet</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* CREATE */}
          {view === 'create' && (
            <View className="p-4" style={{ gap: 16 }}>
              <Text className="text-white/40 text-xs">A new wallet will be created and encrypted with your current password.</Text>
              <View style={{ gap: 12 }}>
                <View style={{ gap: 6 }}>
                  <Text className="text-white/50 text-xs">Wallet name</Text>
                  <TextInput className="rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 border border-white/10" value={addName} onChangeText={setAddName} placeholder="My Wallet" placeholderTextColor="rgba(255,255,255,0.3)" style={{ fontFamily: 'Outfit_400Regular' }} />
                </View>
                <View style={{ gap: 6 }}>
                  <Text className="text-white/50 text-xs">Current password</Text>
                  <TextInput className="rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 border border-white/10" value={addPassword} onChangeText={setAddPassword} placeholder="Enter your wallet password" placeholderTextColor="rgba(255,255,255,0.3)" secureTextEntry style={{ fontFamily: 'Outfit_400Regular' }} />
                </View>
              </View>
              {addError ? <Text className="text-red-400 text-xs">{addError}</Text> : null}
              <TouchableOpacity onPress={handleCreate} disabled={isSubmitting} className="w-full py-3 rounded-2xl bg-[#ABFF7A] items-center" style={{ opacity: isSubmitting ? 0.4 : 1 }}>
                {isSubmitting ? <ActivityIndicator size="small" color="#000" /> : <Text style={{ color: '#000', fontWeight: '700', fontSize: 14 }}>Create Wallet</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* MNEMONIC */}
          {view === 'mnemonic' && (
            <View className="p-4" style={{ gap: 16 }}>
              <View className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-3">
                <Text className="text-yellow-400 text-xs">Write down these 12 words in order. Never share them with anyone.</Text>
              </View>
              <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                {createdMnemonic.split(' ').map((word, i) => (
                  <View key={i} className="flex-row items-center bg-white/5 border border-white/10 rounded-xl px-2.5 py-2" style={{ gap: 4 }}>
                    <Text className="text-white/30 text-[9px]" style={{ width: 14 }}>{i + 1}.</Text>
                    <Text className="text-white text-xs">{word}</Text>
                  </View>
                ))}
              </View>
              <TouchableOpacity onPress={copyMnemonic} className="w-full py-2.5 rounded-2xl border border-white/10 items-center">
                <Text className="text-white/60 text-sm">{copiedMnemonic ? '✓ Copied!' : 'Copy to clipboard'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={resetAndClose} className="w-full py-3 rounded-2xl bg-[#ABFF7A] items-center">
                <Text style={{ color: '#000', fontWeight: '700', fontSize: 14 }}>I saved it — Done</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* IMPORT */}
          {view === 'import' && (
            <View className="p-4" style={{ gap: 16 }}>
              <Text className="text-white/40 text-xs">Import a wallet using its 12-word seed phrase. It will be encrypted with your current password.</Text>
              <View style={{ gap: 12 }}>
                <View style={{ gap: 6 }}>
                  <Text className="text-white/50 text-xs">Wallet name</Text>
                  <TextInput className="rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 border border-white/10" value={addName} onChangeText={setAddName} placeholder="My Wallet" placeholderTextColor="rgba(255,255,255,0.3)" style={{ fontFamily: 'Outfit_400Regular' }} />
                </View>
                <View style={{ gap: 6 }}>
                  <Text className="text-white/50 text-xs">Secret phrase (12 words)</Text>
                  <TextInput className="rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 border border-white/10" value={addMnemonic} onChangeText={setAddMnemonic} placeholder="word1 word2 word3 …" placeholderTextColor="rgba(255,255,255,0.3)" multiline numberOfLines={3} autoCapitalize="none" autoCorrect={false} style={{ fontFamily: 'Outfit_400Regular', height: 80 }} />
                </View>
                <View style={{ gap: 6 }}>
                  <Text className="text-white/50 text-xs">Current password</Text>
                  <TextInput className="rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 border border-white/10" value={addPassword} onChangeText={setAddPassword} placeholder="Enter your wallet password" placeholderTextColor="rgba(255,255,255,0.3)" secureTextEntry style={{ fontFamily: 'Outfit_400Regular' }} />
                </View>
              </View>
              {addError ? <Text className="text-red-400 text-xs">{addError}</Text> : null}
              <TouchableOpacity onPress={handleImport} disabled={isSubmitting} className="w-full py-3 rounded-2xl bg-[#ABFF7A] items-center" style={{ opacity: isSubmitting ? 0.4 : 1 }}>
                {isSubmitting ? <ActivityIndicator size="small" color="#000" /> : <Text style={{ color: '#000', fontWeight: '700', fontSize: 14 }}>Import Wallet</Text>}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Remove confirmation sheet */}
        {removeConfirmId && (
          <View className="absolute inset-0 bg-black/60 justify-end">
            <TouchableOpacity className="absolute inset-0" onPress={() => setRemoveConfirmId(null)} />
            <View className="bg-[#111] rounded-t-3xl p-5" style={{ gap: 12 }}>
              <Text className="text-white text-sm font-semibold text-center">Remove Wallet?</Text>
              <Text className="text-white/40 text-xs text-center">
                {accounts.find(a => a.id === removeConfirmId)?.name} will be removed from this device. Make sure you have your seed phrase saved.
              </Text>
              <TouchableOpacity onPress={() => handleRemove(removeConfirmId)} className="w-full py-3 rounded-2xl bg-red-500 items-center">
                <Text className="text-white font-bold text-sm">Remove</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setRemoveConfirmId(null)} className="w-full py-3 rounded-2xl border border-white/10 items-center">
                <Text className="text-white/60 text-sm">Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  )
}
