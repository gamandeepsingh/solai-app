import { useState, useEffect } from 'react'
import { View, Text, ScrollView, TextInput, TouchableOpacity } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useContacts } from '../../hooks/useContacts'
import { useToast } from '../../components/ui/Toast'
import { isValidSolanaAddress } from '../../lib/solana'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import Header from '../../components/layout/Header'
import type { Contact } from '../../types/contacts'

const AI_PLACEHOLDERS = ['save contact Alice', 'send 1 SOL to mom', 'swap 0.5 SOL → USDC', 'show my balance', 'buy SOL if price drops 10%']

export default function ContactsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { contacts, isLoading, add, remove } = useContacts()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [aiInput, setAiInput] = useState('')
  const [phIdx, setPhIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setPhIdx(i => (i + 1) % AI_PLACEHOLDERS.length), 3000)
    return () => clearInterval(id)
  }, [])

  const filtered: Contact[] = contacts
    .slice().sort((a, b) => a.name.localeCompare(b.name))
    .filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.address.toLowerCase().includes(search.toLowerCase()))

  async function handleAdd() {
    if (!name.trim()) return setError('Name is required')
    if (!isValidSolanaAddress(address)) return setError('Invalid Solana address')
    const normalized = address.trim().toLowerCase()
    const dup = contacts.find((c: Contact) => c.address.trim().toLowerCase() === normalized)
    if (dup) return setError(`Address already saved as "${dup.name}"`)
    setIsSaving(true)
    try {
      await add({ name: name.trim(), address, note: note.trim() || undefined })
      setShowAdd(false); setName(''); setAddress(''); setNote(''); setError('')
    } catch (e: any) { setError(e?.message ?? 'Failed to save contact') }
    setIsSaving(false)
  }

  return (
    <View className="flex-1 bg-black">
      <Header />
      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}>
        <View className="flex-row items-center justify-between py-3">
          <Text className="text-white text-lg font-bold">Contacts</Text>
          <TouchableOpacity onPress={() => setShowAdd(true)} className="w-8 h-8 rounded-full bg-[#ABFF7A] items-center justify-center">
            <Text style={{ color: '#000', fontWeight: '700', fontSize: 18 }}>+</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white/5 border border-white/10 rounded-2xl flex-row items-center px-3 mb-3">
          <Text className="text-white/30 mr-2">⌕</Text>
          <TextInput value={search} onChangeText={setSearch} placeholder="Search contacts..." placeholderTextColor="rgba(255,255,255,0.3)" className="flex-1 py-2 text-sm text-white" style={{ fontFamily: 'Outfit_400Regular' }} />
        </View>

        {isLoading ? <View className="mt-10 items-center"><Spinner /></View>
          : contacts.length === 0
            ? <Text className="text-white/30 text-sm text-center mt-10">No contacts yet</Text>
            : filtered.map((c: Contact) => (
              <View key={c.id} className="bg-white/5 border border-white/5 rounded-2xl p-4 flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-3">
                  <View className="w-9 h-9 rounded-full bg-[#ABFF7A]/20 items-center justify-center">
                    <Text className="text-[#ABFF7A] font-bold text-sm">{c.name[0].toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text className="text-white text-sm font-semibold">{c.name}</Text>
                    <Text className="text-white/30 text-[10px] font-mono">{c.address.slice(0, 8)}…{c.address.slice(-8)}</Text>
                  </View>
                </View>
                <View className="flex-row gap-2">
                  <TouchableOpacity onPress={() => { Clipboard.setStringAsync(c.address); toast('Copied!', 'success') }} className="w-7 h-7 border border-white/10 rounded-full items-center justify-center">
                    <Text className="text-white/50 text-xs">⧉</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => remove(c.id)} className="w-7 h-7 border border-red-500/30 rounded-full items-center justify-center">
                    <Text className="text-red-400 text-xs">✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
        }
      </ScrollView>

      {/* AI input */}
      <View className="absolute bottom-0 left-0 right-0 px-4 pb-4 bg-black border-t border-white/5">
        <View className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl px-4 mt-2">
          <TextInput value={aiInput} onChangeText={setAiInput} placeholder={`Ask "${AI_PLACEHOLDERS[phIdx]}"`} placeholderTextColor="rgba(255,255,255,0.25)" className="flex-1 py-3 text-sm text-white" style={{ fontFamily: 'Outfit_400Regular' }} onSubmitEditing={() => { if (aiInput.trim()) { navigation.navigate('AI', { initialMessage: aiInput }); setAiInput('') } }} returnKeyType="send" />
          <TouchableOpacity onPress={() => { if (aiInput.trim()) { navigation.navigate('AI', { initialMessage: aiInput }); setAiInput('') } }} disabled={!aiInput.trim()} className={!aiInput.trim() ? 'opacity-30 ml-2' : 'ml-2'}>
            <View className="w-7 h-7 rounded-full bg-[#ABFF7A] items-center justify-center">
              <Text style={{ fontSize: 12 }}>↑</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Contact">
        <View className="gap-3">
          <Input label="Name" placeholder="Friend's name" value={name} onChangeText={(t: string) => { setName(t); setError('') }} />
          <Input label="Solana Address" placeholder="Wallet address" value={address} onChangeText={(t: string) => { setAddress(t); setError('') }} autoCapitalize="none" />
          <Input label="Note (optional)" placeholder="e.g. Work wallet" value={note} onChangeText={(t: string) => setNote(t)} error={error} />
          <Button onPress={handleAdd} isLoading={isSaving} fullWidth>Save Contact</Button>
        </View>
      </Modal>
    </View>
  )
}
