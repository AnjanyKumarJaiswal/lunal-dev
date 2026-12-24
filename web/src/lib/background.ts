import { useSyncExternalStore } from 'react'

/*
 * The new task page's background: the field of dots (the default), Christmas
 * or plain, and the dots' color. Kept in this browser, like the theme, and shared live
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

/** For anyone who hasn't picked one. */
export const DEFAULT_BACKGROUND: Background = { style: 'dots', color: DOT_COLORS[0]!.value }

/**
 * The season's background, shown once to everyone, whatever they had picked:
 * what's picked after that is kept (saved with this id). Null after the
 * season, and everyone who didn't pick since is back on what they had.
 */
const SEASON: { id: string; style: BackgroundStyle } | null = { id: 'christmas-2026', style: 'christmas' }

type Saved = Partial<Background> & { season?: string }

const KEY = 'lunal.background'
const listeners = new Set<() => void>()
let current: Background | null = null

export const getBackground = (): Background => {
  if (current) return current
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    const picked = saved?.style && STYLES.includes(saved.style) ? saved.style : DEFAULT_BACKGROUND.style
    current = {
      style: SEASON && saved?.season !== SEASON.id ? SEASON.style : picked,
      color: typeof saved?.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : DEFAULT_BACKGROUND.color,
    }
  } catch {
    current = DEFAULT_BACKGROUND
  }
  return current
}

export const setBackground = (change: Partial<Background>) => {
  current = { ...getBackground(), ...change }
  localStorage.setItem(KEY, JSON.stringify({ ...current, season: SEASON?.id } satisfies Saved))
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useBackground = () => useSyncExternalStore(subscribe, getBackground)
