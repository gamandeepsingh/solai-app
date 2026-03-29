import './src/polyfills'

import { useEffect, useState } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { Svg, Path, Polyline, Circle, Line } from 'react-native-svg'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { WalletProvider, useWallet } from './src/context/WalletContext'
import { AIProvider } from './src/context/AIContext'
import { ToastProvider } from './src/components/ui/Toast'

import type { RootStackParamList, OnboardingStackParamList, MainTabParamList, HomeStackParamList, SettingsStackParamList } from './src/navigation/types'

import WelcomeScreen from './src/screens/Onboarding/Welcome'
import CreateWalletScreen from './src/screens/Onboarding/CreateWallet'
import MnemonicConfirmScreen from './src/screens/Onboarding/MnemonicConfirm'
import ImportWalletScreen from './src/screens/Onboarding/ImportWallet'
import LockScreen from './src/screens/LockScreen'
import HomeScreen from './src/screens/Home'
import AIChatScreen from './src/screens/AIChat'
import OrdersScreen from './src/screens/Orders'
import ContactsScreen from './src/screens/Contacts'
import SettingsScreen from './src/screens/Settings'
import AboutScreen from './src/screens/About'
import SendScreen from './src/screens/Send'
import ReceiveScreen from './src/screens/Receive'
import SwapScreen from './src/screens/Swap'
import HistoryTabScreen from './src/screens/History'

const RootStack = createNativeStackNavigator<RootStackParamList>()
const OnboardingStack = createNativeStackNavigator<OnboardingStackParamList>()
const Tab = createBottomTabNavigator<MainTabParamList>()
const HomeStack = createNativeStackNavigator<HomeStackParamList>()
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>()

function OnboardingNavigator() {
  return (
    <OnboardingStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <OnboardingStack.Screen name="Welcome" component={WelcomeScreen} />
      <OnboardingStack.Screen name="CreateWallet" component={CreateWalletScreen} />
      <OnboardingStack.Screen name="MnemonicConfirm" component={MnemonicConfirmScreen} />
      <OnboardingStack.Screen name="ImportWallet" component={ImportWalletScreen} />
    </OnboardingStack.Navigator>
  )
}

function HomeNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <HomeStack.Screen name="HomeMain" component={HomeScreen} />
      <HomeStack.Screen name="Send" component={SendScreen} />
      <HomeStack.Screen name="Receive" component={ReceiveScreen} />
      <HomeStack.Screen name="Swap" component={SwapScreen} />
    </HomeStack.Navigator>
  )
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <SettingsStack.Screen name="SettingsMain" component={SettingsScreen} />
      <SettingsStack.Screen name="About" component={AboutScreen} />
    </SettingsStack.Navigator>
  )
}

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const color = focused ? '#ABFF7A' : 'rgba(255,255,255,0.3)'
  if (label === 'Home') return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke={color} fill="none" />
      <Polyline points="9,22 9,12 15,12 15,22" stroke={color} fill="none" />
    </Svg>
  )
  if (label === 'AI') return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke={color} fill="none" />
    </Svg>
  )
  if (label === 'Orders') return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="22 7 13.5 15.5 8.5 10.5 2 17" stroke={color} fill="none" />
      <Polyline points="16 7 22 7 22 13" stroke={color} fill="none" />
    </Svg>
  )
  if (label === 'Contacts') return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={color} fill="none" />
      <Circle cx={9} cy={7} r={4} stroke={color} fill="none" />
      <Path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke={color} fill="none" />
      <Path d="M16 3.13a4 4 0 0 1 0 7.75" stroke={color} fill="none" />
    </Svg>
  )
  if (label === 'History') return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="22 12 18 12 15 21 9 3 6 12 2 12" stroke={color} fill="none" />
    </Svg>
  )
  if (label === 'Settings') return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Line x1={4} y1={6} x2={20} y2={6} stroke={color} strokeWidth={2} />
      <Line x1={4} y1={12} x2={20} y2={12} stroke={color} strokeWidth={2} />
      <Line x1={4} y1={18} x2={20} y2={18} stroke={color} strokeWidth={2} />
      <Circle cx={8} cy={6} r={2} fill={color} stroke={color} strokeWidth={0} />
      <Circle cx={16} cy={12} r={2} fill={color} stroke={color} strokeWidth={0} />
      <Circle cx={8} cy={18} r={2} fill={color} stroke={color} strokeWidth={0} />
    </Svg>
  )
  return <View style={{ width: 20, height: 20 }} />
}

function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: { backgroundColor: '#0a0a0a', borderTopColor: 'rgba(255,255,255,0.05)', borderTopWidth: 1, height: 60, paddingBottom: 8 },
        tabBarActiveTintColor: '#ABFF7A',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.3)',
        tabBarLabelStyle: { fontSize: 10 },
        tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeNavigator} />
      <Tab.Screen name="AI" component={AIChatScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Contacts" component={ContactsScreen} />
      <Tab.Screen name="History" component={HistoryTabScreen} />
      <Tab.Screen name="Settings" component={SettingsNavigator} />
    </Tab.Navigator>
  )
}

function RootNavigator() {
  const { isLoading, isLocked, accounts, init } = useWallet()
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    init().then(() => setInitialized(true))
  }, [init])

  if (!initialized || isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#ABFF7A" />
      </View>
    )
  }

  const hasWallet = accounts.length > 0

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {!hasWallet ? (
        <RootStack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : isLocked ? (
        <RootStack.Screen name="Lock" component={LockScreen} />
      ) : (
        <RootStack.Screen name="Main" component={MainNavigator} />
      )}
    </RootStack.Navigator>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <WalletProvider>
        <ToastProvider>
          <AIProvider>
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
          </AIProvider>
        </ToastProvider>
      </WalletProvider>
    </SafeAreaProvider>
  )
}
