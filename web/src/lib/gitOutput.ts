import { useSyncExternalStore } from 'react'

/** What git said, per operation, for the Git Output view. */
export interface GitOutputEntry {
  at: number
  repo: string
  command: string
  ok: boolean
  output: string
}

const MAX = 200
let entries: GitOutputEntry[] = []
const listeners = new Set<() => void>()

export const logGitOutput = (entry: Omit<GitOutputEntry, 'at'>) => {
  entries = [...entries.slice(-(MAX - 1)), { ...entry, at: Date.now() }]
  for (const listener of listeners) listener()
}

export const useGitOutput = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => entries,
  )
