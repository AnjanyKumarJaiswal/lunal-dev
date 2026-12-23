import { Platform, type TextStyle, useColorScheme } from 'react-native'
import { mixed, themeById } from '@/lib/colorThemes'
import { useColorTheme } from '@/lib/prefs'

// Lunal's own colors: the web app's default tokens (web/src/index.css).
const light = {
  background: '#ffffff',
  surface: '#ffffff',
  foreground: '#171717',
  fgMuted: '#737373',
  fgSubtle: '#8f8f8f',
  fgFaint: '#b5b5b5',
  border: '#e6e6e8',
  borderStrong: '#d4d4d8',
  borderFocus: '#b4b4bb',
  sidebar: '#f7f7f8',
  scrim: 'rgba(0, 0, 0, 0.18)',
  wash: 'rgba(0, 0, 0, 0.04)',
  washStrong: 'rgba(0, 0, 0, 0.07)',
  accent: '#4fb0fe',
  brand: '#e14b7d',
  onBrand: '#ffffff',
  danger: '#c4320a',
  dangerSoft: '#fdecea',
  success: '#1e8a4f',
  successSoft: '#e6f6ed',
  warning: '#b25e00',
  warningSoft: '#fff1e0',
  info: '#2456d6',
  infoSoft: '#eaf1ff',
  brandSoft: 'rgba(225, 75, 125, 0.1)',
  brandEdge: 'rgba(225, 75, 125, 0.3)',
  tray: '#f0f0f0',
  text: '#404040',
}

const dark: typeof light = {
  background: '#111113',
  surface: '#19191b',
  foreground: '#ededed',
  fgMuted: '#a1a1a6',
  fgSubtle: '#8b8b92',
  fgFaint: '#5c5c63',
  border: '#2a2a2e',
  borderStrong: '#3a3a40',
  borderFocus: '#4e4e55',
  sidebar: '#0c0c0d',
  scrim: 'rgba(0, 0, 0, 0.5)',
  wash: 'rgba(255, 255, 255, 0.05)',
  washStrong: 'rgba(255, 255, 255, 0.09)',
  accent: '#4fb0fe',
  brand: '#e14b7d',
  onBrand: '#ffffff',
  danger: '#ff8a7a',
  dangerSoft: 'rgba(255, 107, 95, 0.16)',
  success: '#7dcf9f',
  successSoft: 'rgba(95, 200, 138, 0.14)',
  warning: '#f2a15c',
  warningSoft: 'rgba(242, 161, 92, 0.14)',
  info: '#4fb0fe',
  infoSoft: 'rgba(79, 176, 254, 0.14)',
  brandSoft: 'rgba(225, 75, 125, 0.1)',
  brandEdge: 'rgba(225, 75, 125, 0.3)',
  tray: '#0c0c0d',
  text: '#c8c8cc',
}

export type Colors = typeof light

const made = new Map<string, Colors>()
/** One object per theme and mode, so what depends on it changes only when they do. */
const colorsOf = (id: string, isDark: boolean): Colors => {
  const base = isDark ? dark : light
  const theme = themeById(id)
  if (theme.id === 'lunal' || (theme.darkOnly && !isDark)) return base
  const key = `${theme.id}.${isDark}`
  let colors = made.get(key)
  if (!colors) made.set(key, (colors = { ...base, ...mixed(isDark ? theme.dark : theme.light, isDark) }))
  return colors
}

/** The colors of the theme picked in Settings, for the mode the phone is in. */
export const useColors = (): Colors => colorsOf(useColorTheme(), useColorScheme() === 'dark')

/** All other text: Inter, loaded in the root layout, applied by our `Text` and `TextInput`. */
export const sansFont = 'Inter'

/** Mono text (code, keys, branches, paths). */
export const monoFont = Platform.select({ ios: 'Menlo', default: 'monospace' })

/** The smallest a row may be: Apple's 44pt, Android's 48dp. */
export const ROW_HEIGHT = Platform.OS === 'android' ? 48 : 44

/**
 * For text inputs on web: no browser focus ring (a box drawn inside the field). The
 * field shows focus itself, or the caret does. React Native's types don't list 'none'.
 */
export const noFocusRing = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle

/** Whether the phone is in dark mode, for the few things that need more than a token (brand marks, web views). */
export const useIsDark = () => useColorScheme() === 'dark'
