/*
 * Keys as text: "mod+shift+k". `mod` is ⌘ on a Mac and Ctrl elsewhere; the
 * others are `cmd` (meta), `ctrl`, `alt` and `shift`. The key itself comes
 * last: a letter, digit or symbol as typed without Shift ("[" not "{"), or a
 * named key in lower case ("escape", "enter", "arrowup", "f6", "space").
 *
 * A sequence is two keys pressed one after the other, with a space between:
 * "g c" (G, then C), as web apps do it.
 */

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export interface Shortcut {
  key: string
  meta: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
}

const MODIFIERS = new Set(['mod', 'cmd', 'meta', 'ctrl', 'control', 'alt', 'option', 'shift'])

/** The shortcut a string names, or null when it names none. */
export const parseShortcut = (value: string, mac = isMac): Shortcut | null => {
  const parts = value.toLowerCase().trim().split('+')
  // "mod++": the key is "+".
  if (parts.length > 1 && parts.at(-1) === '' && parts.at(-2) === '') parts.splice(-2, 2, '+')
  const key = parts.pop()
  if (!key || MODIFIERS.has(key)) return null
  const shortcut: Shortcut = { key, meta: false, ctrl: false, alt: false, shift: false }
  for (const part of parts) {
    if (part === 'mod') shortcut[mac ? 'meta' : 'ctrl'] = true
    else if (part === 'cmd' || part === 'meta') shortcut.meta = true
    else if (part === 'ctrl' || part === 'control') shortcut.ctrl = true
    else if (part === 'alt' || part === 'option') shortcut.alt = true
    else if (part === 'shift') shortcut.shift = true
    else return null
  }
  return shortcut
}

/** The keys of a shortcut or a two-key sequence, or null when it names none. */
export const parseSequence = (value: string, mac = isMac): Shortcut[] | null => {
  const chords = value.trim().split(/\s+/)
  if (chords.length > 2) return null
  const parsed = chords.map((chord) => parseShortcut(chord, mac))
  return parsed.every((chord): chord is Shortcut => chord !== null) ? parsed : null
}

/** Keys named by where they sit, so Option and Shift (which change what's typed) don't hide them. */
const CODE_KEYS: Record<string, string> = {
  BracketLeft: '[',
  BracketRight: ']',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  Space: 'space',
}

const codeKey = (code: string) => {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase()
  if (/^Digit\d$/.test(code)) return code.slice(5)
  if (/^Numpad\d$/.test(code)) return code.slice(6)
  return CODE_KEYS[code] ?? null
}

const namedKey = (key: string) => (key === ' ' ? 'space' : key.toLowerCase())

const plain = (key: string) => /^[a-z0-9]$/.test(key)

/**
 * What a keydown's key can be called. A plain letter or digit is what was typed, so other layouts
 * keep their letters; otherwise its place on the keyboard too, as Option and Shift change what's
 * typed (Option+1 types "¡", Shift+[ types "{").
 */
const eventKeys = (event: KeyboardEvent): string[] => {
  const typed = namedKey(event.key)
  if (plain(typed)) return [typed]
  const placed = codeKey(event.code)
  return placed && placed !== typed ? [typed, placed] : [typed]
}

export const matchesShortcut = (shortcut: Shortcut, event: KeyboardEvent) =>
  event.metaKey === shortcut.meta &&
  event.ctrlKey === shortcut.ctrl &&
  event.altKey === shortcut.alt &&
  event.shiftKey === shortcut.shift &&
  eventKeys(event).includes(shortcut.key)

/** Whether the key has ⌘, Ctrl or Option: such keys are heard before the focused widget. */
export const hasCommandModifier = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey

const MODIFIER_KEYS = new Set(['Meta', 'Control', 'Alt', 'Shift', 'CapsLock', 'Fn', 'FnLock', 'Hyper', 'Super', 'OS', 'AltGraph'])

/** The shortcut a keydown makes, as text, or null for a lone modifier. Recording writes `mod` for this platform's own. */
export const shortcutFromEvent = (event: KeyboardEvent, mac = isMac): string | null => {
  if (MODIFIER_KEYS.has(event.key) || event.key === 'Dead' || event.key === 'Unidentified') return null
  const typed = namedKey(event.key)
  const key = plain(typed) ? typed : (codeKey(event.code) ?? typed)
  const parts: string[] = []
  if (mac ? event.metaKey : event.ctrlKey) parts.push('mod')
  if (mac && event.ctrlKey) parts.push('ctrl')
  if (!mac && event.metaKey) parts.push('cmd')
  if (event.altKey) parts.push('alt')
  if (event.shiftKey) parts.push('shift')
  parts.push(key)
  return parts.join('+')
}

const chordText = (shortcut: Shortcut) => {
  const parts: string[] = []
  if (shortcut.meta) parts.push('meta')
  if (shortcut.ctrl) parts.push('ctrl')
  if (shortcut.alt) parts.push('alt')
  if (shortcut.shift) parts.push('shift')
  parts.push(shortcut.key)
  return parts.join('+')
}

/** The same keys written one way, to compare: "ctrl+k" and "mod+k" are one on Windows. */
export const normalizeShortcut = (value: string, mac = isMac): string | null => {
  const chords = parseSequence(value, mac)
  return chords ? chords.map(chordText).join(' ') : null
}

/** Whether a key types something ("c", "/", Shift+A): while typing, it's text. */
export const typesText = (shortcut: Shortcut) =>
  !shortcut.meta && !shortcut.ctrl && !shortcut.alt && (shortcut.key.length === 1 || shortcut.key === 'space')

const KEY_LABELS: Record<string, string> = {
  escape: 'Esc',
  enter: '↵',
  space: 'Space',
  tab: 'Tab',
  backspace: '⌫',
  delete: 'Del',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  pageup: 'PgUp',
  pagedown: 'PgDn',
  home: 'Home',
  end: 'End',
}

const keyLabel = (key: string) => KEY_LABELS[key] ?? (key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1))

/** Symbols typed with Shift, shown as typed: Shift+/ is "?". */
const SHIFTED: Record<string, string> = {
  '/': '?',
  '1': '!',
  '2': '@',
  '3': '#',
  '4': '$',
  '5': '%',
  '6': '^',
  '7': '&',
  '8': '*',
  '9': '(',
  '0': ')',
  '-': '_',
  '=': '+',
  '[': '{',
  ']': '}',
  ';': ':',
  "'": '"',
  ',': '<',
  '.': '>',
  '`': '~',
  '\\': '|',
}

/** Which key a cap stands for: a modifier, or the key itself. */
export type CapPart = 'ctrl' | 'alt' | 'shift' | 'meta' | 'key'
export interface Cap {
  label: string
  part: CapPart
}

/** One key's caps: ⌘ ⇧ K on a Mac, Ctrl Shift K elsewhere. */
const chordCaps = (shortcut: Shortcut, mac: boolean): Cap[] => {
  if (shortcut.shift && !shortcut.meta && !shortcut.ctrl && !shortcut.alt && SHIFTED[shortcut.key])
    return [{ label: SHIFTED[shortcut.key]!, part: 'key' }]
  const caps: Cap[] = []
  const add = (on: boolean, label: string, part: CapPart) => on && caps.push({ label, part })
  // Each platform's own order.
  if (mac) {
    add(shortcut.ctrl, '⌃', 'ctrl')
    add(shortcut.alt, '⌥', 'alt')
    add(shortcut.shift, '⇧', 'shift')
    add(shortcut.meta, '⌘', 'meta')
  } else {
    add(shortcut.ctrl, 'Ctrl', 'ctrl')
    add(shortcut.meta, 'Win', 'meta')
    add(shortcut.alt, 'Alt', 'alt')
    add(shortcut.shift, 'Shift', 'shift')
  }
  caps.push({ label: keyLabel(shortcut.key), part: 'key' })
  return caps
}

const chordParts = (shortcut: Shortcut, mac: boolean) => chordCaps(shortcut, mac).map((cap) => cap.label)

/** Each step's key and caps: one for ⌘K, two for "g c". */
export const shortcutCaps = (value: string, mac = isMac): { chord: Shortcut | null; caps: Cap[] }[] => {
  const chords = parseSequence(value, mac)
  return chords ? chords.map((chord) => ({ chord, caps: chordCaps(chord, mac) })) : [{ chord: null, caps: [{ label: value, part: 'key' }] }]
}

/** The keys held down right now: modifiers, and other keys by name ("k", "arrowup", "/"). */
export interface HeldKeys {
  meta: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
  keys: ReadonlySet<string>
}

export const NOTHING_HELD: HeldKeys = { meta: false, ctrl: false, alt: false, shift: false, keys: new Set() }

/** The names a keydown's key goes by, to match a held key against a shortcut's. */
export const keyNames = (event: KeyboardEvent) => eventKeys(event)

/**
 * The caps of a key that are held down, while it could still be what's being pressed: nothing
 * held that it lacks (holding ⌘⇧ leaves ⌘K out), and no other key held.
 */
export const heldParts = (chord: Shortcut, held: HeldKeys): ReadonlySet<CapPart> => {
  const parts = new Set<CapPart>()
  if ((held.meta && !chord.meta) || (held.ctrl && !chord.ctrl) || (held.alt && !chord.alt)) return parts
  // Shift is part of the key for "?" (Shift+/).
  const shiftInKey = chord.shift && !chord.meta && !chord.ctrl && !chord.alt && !!SHIFTED[chord.key]
  if (held.shift && !chord.shift) return parts
  if (held.keys.size && !held.keys.has(chord.key)) return parts
  if (held.meta) parts.add('meta')
  if (held.ctrl) parts.add('ctrl')
  if (held.alt) parts.add('alt')
  if (held.shift && !shiftInKey) parts.add('shift')
  if (held.keys.has(chord.key)) parts.add('key')
  return parts
}

/** Each key to press, a list per step: [["⌘", "K"]], or [["G"], ["C"]] for a sequence. */
export const shortcutChords = (value: string, mac = isMac): string[][] => {
  const chords = parseSequence(value, mac)
  return chords ? chords.map((chord) => chordParts(chord, mac)) : [[value]]
}

/** A shortcut as one piece of text: "⌘⇧K", "Ctrl+Shift+K", or "G C" for a sequence. */
export const formatShortcut = (value: string, mac = isMac) =>
  shortcutChords(value, mac)
    .map((parts) => parts.join(mac ? '' : '+'))
    .join(' ')

/**
 * Keys browsers keep for themselves, which a page never hears: new and closed
 * tabs and windows, moving between tabs, quitting (Chrome, Safari, Firefox).
 */
const BROWSER_KEYS = [
  'mod+n',
  'mod+shift+n',
  'mod+t',
  'mod+shift+t',
  'mod+w',
  'mod+shift+w',
  'mod+q',
  'ctrl+tab',
  'ctrl+shift+tab',
  'ctrl+pageup',
  'ctrl+pagedown',
  ...(isMac ? ['mod+shift+[', 'mod+shift+]', 'mod+alt+arrowleft', 'mod+alt+arrowright'] : []),
]

/** Firefox also keeps ⌘⇧P (a private window). */
const isFirefox = typeof navigator !== 'undefined' && /Firefox\//.test(navigator.userAgent)
const FIREFOX_KEYS = ['mod+shift+p']

export const isBrowserReserved = (value: string, mac = isMac, firefox = isFirefox) => {
  const normalized = normalizeShortcut(value, mac)
  return [...BROWSER_KEYS, ...(firefox ? FIREFOX_KEYS : [])].some((reserved) => normalizeShortcut(reserved, mac) === normalized)
}
