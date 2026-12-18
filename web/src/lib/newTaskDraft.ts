import { useSyncExternalStore } from 'react'

/*
 * The new task page's unsent message, kept in this browser (as t3code keeps
 * draft threads): it comes back when you return to the page, and the sidebar
 * lists it as an "Unsent draft" until it's sent or discarded. Attached files
 * aren't kept.
 */

export interface NewTaskDraft {
  text: string
  /** The environment it was for. */
  environmentId?: string
  updatedAt: string
}

const KEY = 'lunal:new-task-draft'
const listeners = new Set<() => void>()
/** Counts discards from outside the page (the sidebar's ×), so the page empties its box. */
let discards = 0

const read = (): NewTaskDraft | null => {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? 'null') as NewTaskDraft | null
    return draft && typeof draft.text === 'string' && draft.text.trim() ? draft : null
  } catch {
    return null
  }
}

let current = typeof localStorage === 'undefined' ? null : read()
const notify = () => listeners.forEach((listener) => listener())

/** Saves the draft, or forgets it (null, or nothing but spaces). */
export const saveNewTaskDraft = (draft: NewTaskDraft | null) => {
  const next = draft && draft.text.trim() ? draft : null
  if (next?.text === current?.text && next?.environmentId === current?.environmentId) return
  current = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Private mode: the draft lasts for this page only.
  }
  notify()
}

/** Throws the draft away, emptying the new task page's box if it's open. */
export const discardNewTaskDraft = () => {
  discards += 1
  saveNewTaskDraft(null)
  notify()
}

// Another tab saved or sent one.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return
    current = read()
    notify()
  })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useNewTaskDraft = () => useSyncExternalStore(subscribe, () => current)
export const useDraftDiscards = () => useSyncExternalStore(subscribe, () => discards)
export const newTaskDraft = () => current
