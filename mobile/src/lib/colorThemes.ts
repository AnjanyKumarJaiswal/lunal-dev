/*
 * Web's color themes (web/src/lib/colorTheme.ts; web/test/colorThemes.test.ts keeps
 * the two the same): a few base colors for light and dark, the rest mixed from them.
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

export const themeById = (id: string) => COLOR_THEMES.find((theme) => theme.id === id) ?? COLOR_THEMES[0]!

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

/** `percent` of a color over another, as CSS's color-mix does it. */
export const mix = (a: string, percent: number, b: string) => {
  const under = channels(b)
  return `#${channels(a)
    .map((value, i) =>
      Math.round((value * percent + under[i]! * (100 - percent)) / 100)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** A color at `percent` strength over whatever is behind it. */
const see = (hex: string, percent: number) => `rgba(${channels(hex).join(', ')}, ${percent / 100})`

/** The app's colors that follow a theme, from its few, in web's proportions. */
export const mixed = (p: Palette, dark: boolean) => ({
  background: p.background,
  sidebar: p.sidebar,
  surface: p.surface,
  foreground: p.foreground,
  tray: dark ? p.sidebar : mix(p.background, 94, p.foreground),
  border: mix(p.background, 87, p.foreground),
  borderStrong: mix(p.background, 78, p.foreground),
  borderFocus: mix(p.background, 68, p.foreground),
  text: mix(p.foreground, 85, p.background),
  fgMuted: mix(p.foreground, 66, p.background),
  fgSubtle: mix(p.foreground, 55, p.background),
  fgFaint: mix(p.foreground, 32, p.background),
  accent: p.accent,
  info: p.accent,
  infoSoft: see(p.accent, 14),
  wash: see(p.foreground, dark ? 5 : 4),
  washStrong: see(p.foreground, dark ? 9 : 7),
})
