import { useSyncExternalStore } from 'react'
import type { editor } from 'monaco-editor'

/*
 * What the status bar and shortcuts need from the editor that has focus:
 * the cursor, the file's settings, and the editor itself (for ⌘⇧P). Plus the
 * view settings every editor shares (word wrap, minimap), kept across visits.
 */

export interface EditorStatus {
  line: number
  column: number
  /** Characters selected, and in how many selections. */
  selected: number
  selections: number
  language: string
  eol: 'LF' | 'CRLF'
  tabSize: number
  insertSpaces: boolean
}

export interface EditorSettings {
  wordWrap: boolean
  minimap: boolean
  stickyScroll: boolean
  fontSize: number
}

const SETTINGS_KEY = 'lunal:editor-settings'
const DEFAULTS: EditorSettings = { wordWrap: false, minimap: true, stickyScroll: true, fontSize: 13 }

const readSettings = (): EditorSettings => {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<EditorSettings>) }
  } catch {
    return DEFAULTS
  }
}

let status: EditorStatus | null = null
let settings = readSettings()
let activeEditor: editor.ICodeEditor | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const setEditorStatus = (next: EditorStatus | null) => {
  status = next
  notify()
}
export const useEditorStatus = () => useSyncExternalStore(subscribe, () => status)

export const setActiveEditor = (editor: editor.ICodeEditor | null) => {
  activeEditor = editor
}
export const getActiveEditor = () => activeEditor

export const updateEditorSettings = (change: Partial<EditorSettings>) => {
  settings = { ...settings, ...change }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Private mode: they just don't stick.
  }
  notify()
}
export const useEditorSettings = () => useSyncExternalStore(subscribe, () => settings)
