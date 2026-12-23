import { useSyncExternalStore } from 'react'
import { Appearance, AppState, Platform } from 'react-native'
import type { AccessMode } from '@lunal/shared'
import { storage } from '@/lib/storage'

/*
 * What's picked and typed, kept on this phone and shared by every screen that
 * shows it: one store per key, so changing it anywhere updates everywhere.
 */

const values = new Map<string, string>()
const listeners = new Map<string, Set<() => void>>()

const read = (key: string) => {
  let value = values.get(key)
  if (value === undefined) values.set(key, (value = storage.get(key) ?? ''))
  return value
}

// Typing changes a draft on every letter: what changed is written together a moment later,
// and at once when the app is left.
const unsaved = new Set<string>()
let timer: ReturnType<typeof setTimeout> | null = null
const save = () => {
  if (timer) clearTimeout(timer)
  timer = null
  for (const key of unsaved) storage.set(key, values.get(key) || null)
  unsaved.clear()
}
AppState.addEventListener('change', (state) => state !== 'active' && save())

export const setPref = (key: string, value: string) => {
  if (read(key) === value) return
  values.set(key, value)
  unsaved.add(key)
  timer ??= setTimeout(save, 400)
  listeners.get(key)?.forEach((listener) => listener())
}

/** Like useState, for a string kept under `key` ('' when there's none). */
export const usePref = (key: string): [string, (value: string) => void] => {
  const value = useSyncExternalStore(
    (listener) => {
      let set = listeners.get(key)
      if (!set) listeners.set(key, (set = new Set()))
      set.add(listener)
      return () => set.delete(listener)
    },
    () => read(key),
    () => '',
  )
  return [value, (next) => setPref(key, next)]
}

/** Read once, without following it (a draft's first value). */
export const getPref = read

/** Signed out: nothing of this account stays (its drafts and picks), also what wasn't read since the app opened. */
export const clearPrefs = () => {
  for (const key of values.keys()) if (key !== ACCESS_KEY && key !== APPEARANCE_KEY) setPref(key, '')
  save()
  for (const key of storage.keys()) if (/^lunal\.(draft|chat|new-task|terminals|address|desktop)\b/.test(key)) storage.set(key, null)
}

/** How much the agent may do without asking, remembered across tasks. */
const ACCESS_KEY = 'lunal.access'

export const ACCESS_OPTIONS: { value: AccessMode; label: string; hint: string }[] = [
  { value: 'full', label: 'Full access', hint: 'never asks' },
  { value: 'confirm', label: 'Ask first', hint: 'before commands and edits' },
  { value: 'plan', label: 'Plan only', hint: 'reads, changes nothing' },
]

export const useAccessMode = (): [AccessMode, (next: AccessMode) => void] => {
  const [saved, setSaved] = usePref(ACCESS_KEY)
  return [ACCESS_OPTIONS.find((option) => option.value === saved)?.value ?? 'full', setSaved]
}

/** Light or dark, or whichever the phone is in. The phone's own choice, not the account's: it stays after signing out. */
const APPEARANCE_KEY = 'lunal.appearance'
export type AppearanceMode = 'system' | 'light' | 'dark'

export const APPEARANCE_OPTIONS: { value: AppearanceMode; label: string; hint?: string }[] = [
  { value: 'system', label: 'System', hint: 'same as your phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

const toMode = (saved: string) => APPEARANCE_OPTIONS.find((option) => option.value === saved)?.value ?? 'system'

/** Everything follows this: `useColorScheme`, and what the system draws (alerts, the keyboard, bars). The web build has no such switch. */
const wear = (mode: AppearanceMode) => {
  if (Platform.OS !== 'web') Appearance.setColorScheme(mode === 'system' ? 'auto' : mode)
}

/** At launch, before the first screen. */
export const applyAppearance = () => {
  const mode = toMode(read(APPEARANCE_KEY))
  if (mode !== 'system') wear(mode)
}

export const useAppearance = (): [AppearanceMode, (next: AppearanceMode) => void] => {
  const [saved, setSaved] = usePref(APPEARANCE_KEY)
  return [
    toMode(saved),
    (next) => {
      setSaved(next)
      wear(next)
    },
  ]
}
