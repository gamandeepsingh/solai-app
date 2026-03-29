import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react'
import { Animated, Text, View } from 'react-native'

type ToastType = 'success' | 'error' | 'info'

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} })

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const [type, setType] = useState<ToastType>('info')
  const opacity = useRef(new Animated.Value(0)).current
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const toast = useCallback((msg: string, t: ToastType = 'info') => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setMessage(msg)
    setType(t)
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start()
    timerRef.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }).start()
    }, 2500)
  }, [opacity])

  const bgColor = type === 'success' ? '#ABFF7A' : type === 'error' ? '#ef4444' : '#ffffff22'
  const textColor = type === 'success' ? '#000' : '#fff'

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <Animated.View
        style={{ opacity, position: 'absolute', bottom: 90, left: 16, right: 16, zIndex: 999, backgroundColor: bgColor, borderRadius: 16, padding: 14 }}
        pointerEvents="none"
      >
        <Text style={{ color: textColor, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{message}</Text>
      </Animated.View>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
