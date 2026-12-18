/*
 * The new task page's unsent message, kept in this browser: it comes back
 * when you return to the page, until it's sent. Attached files aren't kept.
 */

export interface NewTaskDraft {
  text: string
  /** The environment it was for. */
  environmentId?: string
  updatedAt: string
}

const KEY = 'lunal:new-task-draft'

const read = (): NewTaskDraft | null => {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? 'null') as NewTaskDraft | null
    return draft && typeof draft.text === 'string' && draft.text.trim() ? draft : null
  } catch {
    return null
  }
}

let current = typeof localStorage === 'undefined' ? null : read()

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
}

export const newTaskDraft = () => current
