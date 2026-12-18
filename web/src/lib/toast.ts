/**
 * Tiny self-contained toast store. A single <ToastHost /> (mounted in
 * AppProviders) renders whatever is in here.
 *
 *   toast.success("Saved")
 *   toast.error("Couldn't save", { description: "Check your connection." })
 *   toast.info("Heads up", { duration: Infinity })
 */

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  variant: ToastVariant
  message: string
  description?: string
  duration: number
  /** A button on it ("Undo"); using it dismisses the toast. */
  action?: ToastAction
  /** Bumped when an identical toast is re-fired, restarting its timer. */
  version: number
}

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastOptions {
  description?: string
  action?: ToastAction
  /** Milliseconds before auto-dismiss. `Infinity` keeps it until closed. */
  duration?: number
}

const DEFAULT_DURATION = 4000
const MAX_VISIBLE = 4

let items: ToastItem[] = []
const listeners = new Set<() => void>()
let nextId = 1

const emit = () => {
  for (const listener of listeners) listener()
}

const dismiss = (id: number) => {
  items = items.filter((item) => item.id !== id)
  emit()
}

const push = (variant: ToastVariant, message: string, options: ToastOptions = {}) => {
  const duration = options.duration ?? DEFAULT_DURATION

  // Re-firing the same toast refreshes it instead of stacking duplicates. (Not one with a button: each undoes its own thing.)
  const existing = !options.action && items.find(
    (item) => item.variant === variant && item.message === message && item.description === options.description,
  )
  if (existing) {
    items = items.map((item) =>
      item.id === existing.id ? { ...item, duration, version: item.version + 1 } : item,
    )
    emit()
    return existing.id
  }

  const id = nextId++
  items = [...items, { id, variant, message, description: options.description, action: options.action, duration, version: 0 }].slice(
    -MAX_VISIBLE,
  )
  emit()
  return id
}

export const toast = {
  success: (message: string, options?: ToastOptions) => push('success', message, options),
  error: (message: string, options?: ToastOptions) => push('error', message, options),
  info: (message: string, options?: ToastOptions) => push('info', message, options),
  dismiss,
}

export const subscribeToasts = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getToasts = () => items
