import { useSyncExternalStore } from 'react'

/*
 * Little sounds for any agent: a double pop when it asks you something
 * (a permission, a choice, a question) and a ting when its run finishes.
 * Made with Web Audio, so no files. On by default; the choice is kept in
 * this browser and can be turned off in Settings → General.
 */

const KEY = 'lunal.sounds'
const listeners = new Set<() => void>()
let enabled: boolean | null = null

const read = () => {
  if (enabled !== null) return enabled
  try {
    enabled = localStorage.getItem(KEY) !== 'off'
  } catch {
    enabled = true
  }
  return enabled
}

export const setSoundsEnabled = (on: boolean) => {
  enabled = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Private mode: kept for this visit only.
  }
  for (const listener of listeners) listener()
}

export const useSoundsEnabled = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    read,
    () => true,
  )

let context: AudioContext | null = null

const audio = () => {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

/** One soft tone: a quick attack, then it fades. */
const tone = (ctx: AudioContext, at: number, from: number, to: number, length: number, volume: number) => {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.6)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + length + 0.02)
}

/** The agent needs you: two pops, a quarter second apart. */
export const playAskSound = () => {
  if (!read()) return
  const ctx = audio()
  if (!ctx) return
  const now = ctx.currentTime
  for (const at of [now, now + 0.25]) tone(ctx, at, 520, 880, 0.14, 0.18)
}

/** The run is over: a bright ting. */
export const playDoneSound = () => {
  if (!read()) return
  const ctx = audio()
  if (!ctx) return
  const now = ctx.currentTime
  tone(ctx, now, 1568, 1568, 0.9, 0.16)
  tone(ctx, now, 3136, 3136, 0.5, 0.05)
}
