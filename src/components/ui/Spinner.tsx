import { ActivityIndicator } from 'react-native'

export default function Spinner({ color = '#ABFF7A', size = 'small' }: { color?: string; size?: 'small' | 'large' }) {
  return <ActivityIndicator color={color} size={size} />
}
