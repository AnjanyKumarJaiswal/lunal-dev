import { useSyncExternalStore } from 'react'

/*
 * The new task page's background: the field of dots, Christmas (the default
 * for the season) or plain, and the dots' color. Kept in this browser, like the theme, and shared live
 * so a change in Settings shows everywhere at once.
 */

/** Dots, snow with Santa, nothing, or your own picture (stored on the server, see useBackgroundImage). */
export type BackgroundStyle = 'dots' | 'christmas' | 'plain' | 'image'

const STYLES: readonly string[] = ['dots', 'christmas', 'plain', 'image'] satisfies BackgroundStyle[]

export interface Background {
  style: BackgroundStyle
  /** The dots' color, as hex. */
  color: string
}

export const DOT_COLORS = [
  { value: '#E14B7D', label: 'Raspberry' },
  { value: '#0095FF', label: 'Blue' },
  { value: '#8B7CFF', label: 'Violet' },
  { value: '#3CCB7F', label: 'Green' },
  { value: '#FFB547', label: 'Amber' },
  { value: '#A1A1AA', label: 'Gray' },
]

/** For anyone who hasn't picked one. Christmas for the season: back to 'dots' after it. */
export const DEFAULT_BACKGROUND: Background = { style: 'christmas', color: DOT_COLORS[0]!.value }

const KEY = 'lunal.background'
const listeners = new Set<() => void>()
let current: Background | null = null

const read = (): Background => {
  if (current) return current
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Background> | null
    current = {
      style: saved?.style && STYLES.includes(saved.style) ? saved.style : DEFAULT_BACKGROUND.style,
      color: typeof saved?.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : DEFAULT_BACKGROUND.color,
    }
  } catch {
    current = DEFAULT_BACKGROUND
  }
  return current
}

export const setBackground = (change: Partial<Background>) => {
  current = { ...read(), ...change }
  localStorage.setItem(KEY, JSON.stringify(current))
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useBackground = () => useSyncExternalStore(subscribe, read)
