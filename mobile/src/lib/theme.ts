import { useColorScheme } from 'react-native'

// The web app's default tokens (web/src/index.css).
const light = {
  background: '#ffffff',
  surface: '#ffffff',
  foreground: '#171717',
  fgMuted: '#737373',
  fgSubtle: '#8f8f8f',
  fgFaint: '#b5b5b5',
  border: '#e6e6e8',
  wash: 'rgba(0, 0, 0, 0.04)',
  washStrong: 'rgba(0, 0, 0, 0.07)',
  accent: '#4fb0fe',
  brand: '#e14b7d',
  onBrand: '#ffffff',
  danger: '#c4320a',
}

const dark: typeof light = {
  background: '#111113',
  surface: '#19191b',
  foreground: '#ededed',
  fgMuted: '#a1a1a6',
  fgSubtle: '#8b8b92',
  fgFaint: '#5c5c63',
  border: '#2a2a2e',
  wash: 'rgba(255, 255, 255, 0.05)',
  washStrong: 'rgba(255, 255, 255, 0.09)',
  accent: '#4fb0fe',
  brand: '#e14b7d',
  onBrand: '#ffffff',
  danger: '#ff8a7a',
}

export type Colors = typeof light

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light)
