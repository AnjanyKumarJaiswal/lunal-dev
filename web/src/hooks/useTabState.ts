import { useCallback, useState } from 'react'

/**
 * State kept for as long as this browser tab is open: it survives moving
 * around the app and reloading, but a new tab (or the tab closed and
 * reopened) starts again from `initial`.
 */
export function useTabState(key: string, initial: string): [string, (value: string) => void] {
  const storageKey = `lunal.tab.${key}`
  const [value, setValue] = useState(() => {
    try {
      return sessionStorage.getItem(storageKey) ?? initial
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (next: string) => {
      setValue(next)
      try {
        if (next) sessionStorage.setItem(storageKey, next)
        else sessionStorage.removeItem(storageKey)
      } catch {
        // Storage blocked: kept for this page only.
      }
    },
    [storageKey],
  )
  return [value, set]
}
