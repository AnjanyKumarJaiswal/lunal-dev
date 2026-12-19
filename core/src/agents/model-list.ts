import { readFileSync } from 'node:fs'
import type { AgentModel } from '@lunal/shared'

/*
 * Every agent's models, so a new key shows the full list before the agent has
 * ever run. The copy in this repo (core/assets/model-list.json) ships with the
 * server; the server also reads the same file from GitHub's main branch about
 * hourly, so a new model goes live by editing that file, without a release.
 * An agent missing from the file keeps the models its definition names.
 */

const REMOTE_URL = 'https://raw.githubusercontent.com/rinkitadhana/lunal/main/core/assets/model-list.json'
const REFRESH_MS = 60 * 60_000
/** After a failed fetch, wait this long before trying again (the list we have keeps serving). */
const RETRY_MS = 5 * 60_000

interface ModelList {
  version: number
  agents: Record<string, AgentModel[]>
}

/** The file's shape, or null: a broken edit on main must not empty the picker. */
const parse = (value: unknown): ModelList | null => {
  if (!value || typeof value !== 'object') return null
  const { version, agents } = value as { version?: unknown; agents?: unknown }
  if (typeof version !== 'number' || !agents || typeof agents !== 'object') return null
  const clean: Record<string, AgentModel[]> = {}
  for (const [agent, models] of Object.entries(agents)) {
    if (!Array.isArray(models)) return null
    const valid = models.filter(
      (m): m is AgentModel => !!m && typeof m === 'object' && typeof m.id === 'string' && typeof m.label === 'string' && !!m.label,
    )
    if (valid.length) clean[agent] = valid
  }
  return { version, agents: clean }
}

const bundled = parse(JSON.parse(readFileSync(new URL('../../assets/model-list.json', import.meta.url), 'utf8')))
if (!bundled) throw new Error('core/assets/model-list.json is not a valid model list')

let current: ModelList = bundled
let fetchedAt = 0
let loading: Promise<void> | null = null

/** Reads the list from main when it's older than an hour; keeps what it has if that fails. Never throws. */
export const refreshModelList = () =>
  Date.now() - fetchedAt < REFRESH_MS
    ? Promise.resolve()
    : (loading ??= (async () => {
        try {
          const res = await fetch(REMOTE_URL, { signal: AbortSignal.timeout(10_000) })
          if (!res.ok) throw new Error(`model list ${res.status}`)
          const list = parse(await res.json())
          if (!list) throw new Error('model list on main is not valid')
          // An older file (main behind a deploy) doesn't replace a newer one.
          if (list.version >= current.version) current = list
          fetchedAt = Date.now()
        } catch (error) {
          fetchedAt = Date.now() - REFRESH_MS + RETRY_MS
          console.warn('Model list fetch failed:', error)
        } finally {
          loading = null
        }
      })())

/** The models listed for an agent, or undefined when the list doesn't cover it. */
export const listedModels = (agentId: string): AgentModel[] | undefined => current.agents[agentId]
