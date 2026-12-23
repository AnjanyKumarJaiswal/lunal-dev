import { useCallback, useSyncExternalStore } from 'react'

/** Below Tailwind's `md`: the app's phone layout (one column, the sidebar a drawer). */
export const PHONE = '(max-width: 767px)'
/** A touch screen with no mouse: nothing to hover, no keyboard to count on. Tailwind's `touch:` variant. */
export const TOUCH = '(hover: none) and (pointer: coarse)'

export const matches = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches

/** Whether a media query matches, kept up to date as the window changes. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => matches(query),
    () => false,
  )
}
