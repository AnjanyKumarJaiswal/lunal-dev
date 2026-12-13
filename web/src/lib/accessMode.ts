import { useState } from 'react'
import type { AccessMode } from '@lunal/shared'

/** How much the agent may do without asking, remembered across tasks. */
const KEY = 'lunal.access'

export const ACCESS_OPTIONS: { value: AccessMode; label: string; hint: string }[] = [
  { value: 'full', label: 'Full access', hint: 'never asks' },
  { value: 'confirm', label: 'Ask first', hint: 'before commands and edits' },
  { value: 'plan', label: 'Plan only', hint: 'reads, changes nothing' },
]

const read = (): AccessMode => {
  const saved = localStorage.getItem(KEY)
  return ACCESS_OPTIONS.some((option) => option.value === saved) ? (saved as AccessMode) : 'full'
}

export const useAccessMode = () => {
  const [access, setAccess] = useState(read)
  return [
    access,
    (next: AccessMode) => {
      localStorage.setItem(KEY, next)
      setAccess(next)
    },
  ] as const
}
