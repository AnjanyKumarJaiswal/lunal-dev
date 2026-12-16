import { useSyncExternalStore } from 'react'

/*
 * Color themes: well-known open-source schemes, each as a few base colors for
 * light and dark. The rest (borders, muted text, washes) is mixed from them,
 * so one palette restyles the whole app. Kept in this browser, like the mode.
 */

export interface Palette {
  /** The page. */
  background: string
  /** The window around the page: the sidebar. */
  sidebar: string
  /** Cards, menus and fields on the page. */
  surface: string
  /** Text. */
  foreground: string
  /** Links, focus and info. */
  accent: string
}

export interface ColorTheme {
  id: string
  name: string
  light: Palette
  /** Themes without a light version keep Lunal's light colors. */
  dark: Palette
  /** It changes only dark mode. */
  darkOnly?: boolean
}

const LUNAL_LIGHT: Palette = { background: '#ffffff', sidebar: '#f7f7f8', surface: '#ffffff', foreground: '#171717', accent: '#2456d6' }
const LUNAL_DARK: Palette = { background: '#111113', sidebar: '#0c0c0d', surface: '#19191b', foreground: '#ededed', accent: '#4fb0fe' }

export const COLOR_THEMES: ColorTheme[] = [
  { id: 'lunal', name: 'Lunal', light: LUNAL_LIGHT, dark: LUNAL_DARK },
  {
    id: 'oled',
    name: 'OLED',
    light: LUNAL_LIGHT,
    dark: { background: '#000000', sidebar: '#000000', surface: '#0b0b0c', foreground: '#ededed', accent: '#4fb0fe' },
    darkOnly: true,
  },
  {
    id: 'catppuccin',
    name: 'Catppuccin',
    light: { background: '#eff1f5', sidebar: '#e6e9ef', surface: '#f7f8fa', foreground: '#4c4f69', accent: '#8839ef' },
    dark: { background: '#1e1e2e', sidebar: '#181825', surface: '#24243a', foreground: '#cdd6f4', accent: '#cba6f7' },
  },
  {
    id: 'dracula',
    name: 'Dracula',
    light: LUNAL_LIGHT,
    dark: { background: '#282a36', sidebar: '#21222c', surface: '#2f3241', foreground: '#f8f8f2', accent: '#bd93f9' },
    darkOnly: true,
  },
  {
    id: 'everforest',
    name: 'Everforest',
    light: { background: '#fdf6e3', sidebar: '#f4f0d9', surface: '#fffbef', foreground: '#5c6a72', accent: '#8da101' },
    dark: { background: '#2d353b', sidebar: '#232a2e', surface: '#343f44', foreground: '#d3c6aa', accent: '#a7c080' },
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    light: { background: '#fbf1c7', sidebar: '#f2e5bc', surface: '#fdf6d8', foreground: '#3c3836', accent: '#af3a03' },
    dark: { background: '#282828', sidebar: '#1d2021', surface: '#32302f', foreground: '#ebdbb2', accent: '#fe8019' },
  },
  {
    id: 'nord',
    name: 'Nord',
    light: { background: '#eceff4', sidebar: '#e5e9f0', surface: '#f8f9fb', foreground: '#2e3440', accent: '#5e81ac' },
    dark: { background: '#2e3440', sidebar: '#272c36', surface: '#3b4252', foreground: '#eceff4', accent: '#88c0d0' },
  },
  {
    id: 'one',
    name: 'One',
    light: { background: '#fafafa', sidebar: '#f0f0f0', surface: '#ffffff', foreground: '#383a42', accent: '#4078f2' },
    dark: { background: '#282c34', sidebar: '#21252b', surface: '#2c313a', foreground: '#abb2bf', accent: '#61afef' },
  },
  {
    id: 'rose-pine',
    name: 'Rosé Pine',
    light: { background: '#faf4ed', sidebar: '#f2e9e1', surface: '#fffaf3', foreground: '#575279', accent: '#d7827e' },
    dark: { background: '#191724', sidebar: '#16141f', surface: '#1f1d2e', foreground: '#e0def4', accent: '#ebbcba' },
  },
  {
    id: 'solarized',
    name: 'Solarized',
    light: { background: '#fdf6e3', sidebar: '#eee8d5', surface: '#fffbf0', foreground: '#586e75', accent: '#268bd2' },
    dark: { background: '#002b36', sidebar: '#00212b', surface: '#073642', foreground: '#93a1a1', accent: '#268bd2' },
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    light: { background: '#e1e2e7', sidebar: '#d5d6db', surface: '#eceef3', foreground: '#3760bf', accent: '#2e7de9' },
    dark: { background: '#1a1b26', sidebar: '#16161e', surface: '#1f2335', foreground: '#c0caf5', accent: '#7aa2f7' },
  },
]

const KEY = 'lunal.color-theme'
const listeners = new Set<() => void>()
let current: string | null = null

const read = () => {
  if (current) return current
  try {
    const saved = localStorage.getItem(KEY)
    current = COLOR_THEMES.some((theme) => theme.id === saved) ? saved! : 'lunal'
  } catch {
    current = 'lunal'
  }
  return current
}

export const themeById = (id: string) => COLOR_THEMES.find((theme) => theme.id === id) ?? COLOR_THEMES[0]!

/** Every color the app uses, from a palette's few. */
const variables = (p: Palette, dark: boolean) => {
  const mix = (a: string, percent: number, b: string) => `color-mix(in srgb, ${a} ${percent}%, ${b})`
  return {
    '--background': p.background,
    '--sidebar': p.sidebar,
    '--surface': p.surface,
    '--foreground': p.foreground,
    '--surface-hover': mix(p.surface, 94, p.foreground),
    '--primary': mix(p.surface, 92, p.foreground),
    '--tray': dark ? p.sidebar : mix(p.background, 94, p.foreground),
    '--muted': mix(p.background, 86, p.foreground),
    '--border': mix(p.background, 87, p.foreground),
    '--border-strong': mix(p.background, 78, p.foreground),
    '--border-focus': mix(p.background, 68, p.foreground),
    '--text': mix(p.foreground, 85, p.background),
    '--fg-muted': mix(p.foreground, 66, p.background),
    '--fg-subtle': mix(p.foreground, 55, p.background),
    '--fg-faint': mix(p.foreground, 32, p.background),
    '--accent': p.accent,
    '--info': p.accent,
    '--info-soft': mix(p.accent, 14, 'transparent'),
    '--focus': mix(p.accent, 80, 'transparent'),
    '--wash': mix(p.foreground, dark ? 5 : 4, 'transparent'),
    '--wash-strong': mix(p.foreground, dark ? 9 : 7, 'transparent'),
  }
}

const block = (selector: string, vars: Record<string, string>) =>
  `${selector}{${Object.entries(vars)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}`

/** Puts the theme's colors on the page (Lunal's own needs nothing: they're the stylesheet's). */
export const applyColorTheme = (id = read()) => {
  const theme = themeById(id)
  let style = document.getElementById('lunal-color-theme')
  if (theme.id === 'lunal') return style?.remove()
  if (!style) {
    style = document.createElement('style')
    style.id = 'lunal-color-theme'
    document.head.appendChild(style)
  }
  // `html` outranks the stylesheet's :root and .dark.
  style.textContent = [
    theme.darkOnly ? '' : block('html:not(.dark)', variables(theme.light, false)),
    block('html.dark', variables(theme.dark, true)),
  ].join('')
}

export const setColorTheme = (id: string) => {
  current = themeById(id).id
  try {
    localStorage.setItem(KEY, current)
  } catch {
    // Storage blocked: it lasts until the page reloads.
  }
  applyColorTheme(current)
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useColorTheme = () => useSyncExternalStore(subscribe, read)

// --- Brand color: your messages and what's chosen. Its own choice, kept over any theme. ---

export const DEFAULT_BRAND = '#E14B7D'
const BRAND_KEY = 'lunal.brand'
let brand: string | null = null

const readBrand = () => {
  if (brand) return brand
  try {
    const saved = localStorage.getItem(BRAND_KEY)
    brand = saved && /^#[0-9a-f]{6}$/i.test(saved) ? saved : DEFAULT_BRAND
  } catch {
    brand = DEFAULT_BRAND
  }
  return brand
}

// Text on a solid brand fill: white on deep colors, near-black on light ones.
// The cut sits above the contrast midpoint so mid tones like raspberry get white.
const onBrand = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.35 ? '#1a1a1a' : '#ffffff'
}

export const applyBrand = (color = readBrand()) => {
  let style = document.getElementById('lunal-brand')
  if (color.toLowerCase() === DEFAULT_BRAND.toLowerCase()) return style?.remove()
  if (!style) {
    style = document.createElement('style')
    style.id = 'lunal-brand'
    document.head.appendChild(style)
  }
  // `html:root` outranks the stylesheet's :root and .dark.
  style.textContent = `html:root{--brand:${color};--on-brand:${onBrand(color)}}`
}

export const setBrand = (color: string) => {
  brand = color
  try {
    localStorage.setItem(BRAND_KEY, color)
  } catch {
    // Storage blocked: it lasts until the page reloads.
  }
  applyBrand(color)
  for (const listener of listeners) listener()
}

export const useBrand = () => useSyncExternalStore(subscribe, readBrand)
