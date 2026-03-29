import { TouchableOpacity, Text, ActivityIndicator, type TouchableOpacityProps } from 'react-native'

interface Props extends TouchableOpacityProps {
  variant?: 'primary' | 'ghost' | 'danger'
  isLoading?: boolean
  children: React.ReactNode
  fullWidth?: boolean
}

export default function Button({ variant = 'primary', isLoading, children, fullWidth, style, disabled, ...rest }: Props) {
  const base = 'rounded-2xl py-3 px-6 flex-row items-center justify-center'
  const variants = {
    primary: 'bg-[#ABFF7A]',
    ghost: 'border border-white/20 bg-transparent',
    danger: 'border border-red-500/40 bg-transparent',
  }
  const textColors = { primary: '#000', ghost: '#fff', danger: '#f87171' }

  return (
    <TouchableOpacity
      className={`${base} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${disabled || isLoading ? 'opacity-40' : ''}`}
      disabled={disabled || isLoading}
      activeOpacity={0.75}
      style={style}
      {...rest}
    >
      {isLoading
        ? <ActivityIndicator size="small" color={textColors[variant]} />
        : <Text style={{ color: textColors[variant], fontWeight: '600', fontSize: 15 }}>{children}</Text>
      }
    </TouchableOpacity>
  )
}
