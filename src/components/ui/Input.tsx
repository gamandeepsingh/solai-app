import { View, Text, TextInput, type TextInputProps } from 'react-native'

interface Props extends TextInputProps {
  label?: string
  error?: string
}

export default function Input({ label, error, ...rest }: Props) {
  return (
    <View className="gap-1">
      {label && <Text className="text-xs text-white/50 mb-1">{label}</Text>}
      <TextInput
        className="rounded-2xl px-4 py-3 text-sm bg-white/5 border border-white/10 text-white"
        placeholderTextColor="rgba(255,255,255,0.3)"
        style={{ fontFamily: 'Outfit_400Regular' }}
        {...rest}
      />
      {error && <Text className="text-xs text-red-400 mt-1">{error}</Text>}
    </View>
  )
}
