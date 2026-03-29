export type OnboardingStackParamList = {
  Welcome: undefined
  CreateWallet: undefined
  MnemonicConfirm: { mnemonic: string; password: string }
  ImportWallet: undefined
}

export type MainTabParamList = {
  Home: undefined
  AI: undefined
  Orders: undefined
  Contacts: undefined
  History: undefined
  Settings: undefined
}

export type HomeStackParamList = {
  HomeMain: undefined
  Send: { recipient?: string; token?: string } | undefined
  Receive: undefined
  Swap: undefined
}

export type SettingsStackParamList = {
  SettingsMain: undefined
  About: undefined
}

export type RootStackParamList = {
  Onboarding: undefined
  Lock: undefined
  Main: undefined
}
