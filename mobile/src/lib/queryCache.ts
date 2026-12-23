import { focusManager, type QueryClient, type QueryKey } from '@tanstack/react-query'
import { AppState } from 'react-native'
import { storage } from '@/lib/storage'

/*
 * The lists every screen starts from, kept on this phone, so opening the app
 * shows threads, environments and agents at once and catches up behind them.
 * One account's at a time, and none after signing out. No secrets are in these:
 * core never sends keys or variables' values with them.
 */

const KEY = 'lunal.cache'
/** Bumped when the shape of what's kept changes: an older app's copy is dropped. */
const VERSION = 1
/** The first part of each kept query's key. The task list's own pages are kept, not searches. */
const KEPT = new Set(['get-me', 'tasks', 'environments', 'provider-credentials', 'agents', 'providers', 'settings'])
/** Past this the copy costs more to read at launch than it saves. */
const MAX_LENGTH = 1_500_000

type Saved = { version: number; userId: string; queries: [QueryKey, unknown, number][] }

/** Fills the cache with what this account last saw. All of it counts as old, so each is read again when it's shown. */
export const restoreQueries = (client: QueryClient, userId: string) => {
  try {
    const saved = JSON.parse(storage.get(KEY) ?? 'null') as Saved | null
    if (saved?.version !== VERSION || saved.userId !== userId) return storage.set(KEY, null)
    for (const [queryKey, data, updatedAt] of saved.queries) {
      if (client.getQueryData(queryKey) !== undefined) continue
      client.setQueryData(queryKey, data, { updatedAt })
      void client.invalidateQueries({ queryKey, exact: true, refetchType: 'none' })
    }
  } catch {
    storage.set(KEY, null)
  }
}

const save = (client: QueryClient, userId: string) => {
  const queries = client
    .getQueryCache()
    .getAll()
    // Only whole lists: ['provider-credentials', id, 'sizes'] and the like are read when they're needed.
    .filter(
      ({ queryKey, state }) => KEPT.has(String(queryKey[0])) && queryKey.length <= (queryKey[0] === 'tasks' ? 3 : 2) && state.data != null,
    )
    .map(({ queryKey, state }): Saved['queries'][number] => [queryKey, state.data, state.dataUpdatedAt])
  const text = JSON.stringify({ version: VERSION, userId, queries } satisfies Saved)
  storage.set(KEY, text.length > MAX_LENGTH ? null : text)
}

/** Keeps the copy current while signed in: when the app is left, and now and then while it's open. */
export const keepQueries = (client: QueryClient, userId: string) => {
  let changed = false
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'success' && KEPT.has(String(event.query.queryKey[0]))) changed = true
  })
  const write = () => {
    if (!changed) return
    changed = false
    save(client, userId)
  }
  const timer = setInterval(write, 30_000)
  const state = AppState.addEventListener('change', (next) => next !== 'active' && write())
  return () => {
    unsubscribe()
    clearInterval(timer)
    state.remove()
  }
}

export const forgetQueries = () => storage.set(KEY, null)

/** Coming back to the app counts as focus, as a browser tab's does, for the queries that ask for it. */
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener('change', (state) => setFocused(state === 'active'))
  return () => subscription.remove()
})
