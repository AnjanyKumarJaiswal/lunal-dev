import { readFileSync } from 'node:fs'
import type { AgentModel } from '@lunal/shared'
import { listedIds, MAX_MODELS, registryModels, toModel } from './models.js'

/*
 * Every agent's models, so a new key shows the full list before the agent has
 * ever run. The copy in this repo (core/assets/model-list.json) ships with the
 * server; the server also reads the same file from GitHub's main branch about
 * hourly, so a new model goes live by editing that file, without a release.
 * An agent is listed one of two ways: by hand under `agents` (ids as the
 * agent takes them, like Claude Code's aliases), or under `fromCatalog` by the
 * model provider it uses, whose coding models come from models.dev, newest
 * first. One missing from both keeps the models its definition names.
 */

const REMOTE_URL = 'https://raw.githubusercontent.com/lunal-cloud/lunal/main/core/assets/model-list.json'
const REFRESH_MS = 60 * 60_000
/** After a failed fetch, wait this long before trying again (the list we have keeps serving). */
const RETRY_MS = 5 * 60_000

interface CatalogSource {
  provider: string
  /** Put before each id, for agents that take "provider/model". */
  prefix?: string
  /** Only ids that match, and none that match `exclude` (regular expressions, case ignored). */
  match?: string
  exclude?: string
}

interface ModelList {
  version: number
  agents: Record<string, AgentModel[]>
  /** Agent → the models.dev provider whose models it takes, as they're named there. */
  fromCatalog: Record<string, CatalogSource>
}

/** The file's shape, or null: a broken edit on main must not empty the picker. */
const parse = (value: unknown): ModelList | null => {
  if (!value || typeof value !== 'object') return null
  const { version, agents, fromCatalog } = value as { version?: unknown; agents?: unknown; fromCatalog?: unknown }
  if (typeof version !== 'number' || !agents || typeof agents !== 'object') return null
  const catalog: ModelList['fromCatalog'] = {}
  for (const [agent, entry] of Object.entries(fromCatalog && typeof fromCatalog === 'object' ? fromCatalog : {})) {
    const { provider, prefix, match, exclude } = (entry ?? {}) as Record<string, unknown>
    if (typeof provider !== 'string' || !provider) continue
    const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined)
    catalog[agent] = { provider, prefix: text(prefix), match: text(match), exclude: text(exclude) }
  }
  const clean: Record<string, AgentModel[]> = {}
  for (const [agent, models] of Object.entries(agents)) {
    if (!Array.isArray(models)) return null
    const valid = models.filter(
      (m): m is AgentModel =>
        !!m &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        typeof m.label === 'string' &&
        !!m.label &&
        (m.aliases === undefined || Array.isArray(m.aliases)),
    )
    if (valid.length) clean[agent] = valid
  }
  return { version, agents: clean, fromCatalog: catalog }
}

const bundled = parse(JSON.parse(readFileSync(new URL('../../assets/model-list.json', import.meta.url), 'utf8')))
if (!bundled) throw new Error('core/assets/model-list.json is not a valid model list')

let current: ModelList = bundled
let fetchedAt = 0
let loading: Promise<void> | null = null
/** The `fromCatalog` agents' models, as last read from models.dev. */
let catalogModels: Record<string, AgentModel[]> = {}

/** Fills the `fromCatalog` agents from models.dev; keeps an agent's last list when that comes back empty. */
const readCatalog = async (list: ModelList) => {
  const next = { ...catalogModels }
  await Promise.all(
    Object.entries(list.fromCatalog).map(async ([agent, { provider, prefix, match, exclude }]) => {
      const keep = match ? new RegExp(match, 'i') : null
      const drop = exclude ? new RegExp(exclude, 'i') : null
      const models = (await registryModels(provider))
        .filter((model) => (!keep || keep.test(model.id)) && !drop?.test(model.id))
        .slice(0, MAX_MODELS)
        .map((model) => toModel(model.id, model, prefix))
      if (models.length) next[agent] = models
    }),
  )
  catalogModels = next
}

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
        }
        try {
          await readCatalog(current)
        } catch (error) {
          console.warn('Model catalog read failed:', error)
        } finally {
          loading = null
        }
      })())

/** The models listed for an agent, or undefined when the list doesn't cover it. */
export const listedModels = (agentId: string): AgentModel[] | undefined => current.agents[agentId] ?? catalogModels[agentId]

const family = (model: AgentModel) => model.label.split(' ')[0]!.toLowerCase()

/**
 * A key keeps the models its agent listed when it last ran. Once an alias there
 * ("opus") means a newer model in the list by hand, that saved one is behind:
 * the alias gets the newer name, and the model it meant stays, by its own id.
 * Only what the key already had is renamed, so it isn't offered models it can't use.
 */
const caughtUp = (listed: AgentModel[], models: AgentModel[]): AgentModel[] => {
  const renamed = new Map<AgentModel, AgentModel>()
  for (const model of models) {
    const now = listed.find((m) => m.id === model.id)
    if (now && family(now) === family(model) && now.label.localeCompare(model.label, 'en', { numeric: true }) > 0) renamed.set(model, now)
  }
  if (!renamed.size) return models
  const result = models.map((model) => {
    const now = renamed.get(model)
    if (now) return { ...model, ...now }
    // "Default (Opus 5.5)" follows the alias it names.
    const meant = [...renamed].find(([before]) => model.label === `Default (${before.label})`)
    return meant ? { ...model, label: `Default (${meant[1].label})` } : model
  })
  for (const before of renamed.keys()) {
    const own = listed.find((m) => m.label === before.label)
    if (own && !result.some((m) => m.id === own.id || m.label === own.label)) result.push({ ...before, ...own })
  }
  return result
}

/**
 * An agent's models with the ids and in the order the list has them by hand, so
 * the picker doesn't reshuffle or lose a choice once the agent reports its own.
 * Ones the list doesn't have (older versions) come after, by family in that same
 * order, newest first. Agents without a list by hand keep theirs as they are.
 */
export const asListed = (agentId: string, models: AgentModel[]): AgentModel[] => {
  const listed = current.agents[agentId]
  if (!listed) return models
  const families = [...new Set(listed.map(family))]
  // The agent may call a model by its alias ("fable" for "claude-fable-5-2"). The name has
  // to match too: an older agent's "fable" is an older Fable.
  const withListedId = (model: AgentModel): AgentModel => {
    const same = listed.find((m) => m.aliases?.includes(model.id) && m.label === model.label)
    return same ? { ...model, id: same.id, aliases: same.aliases } : model
  }
  const place = (model: AgentModel) => {
    const at = listed.findIndex((m) => m.id === model.id)
    if (at >= 0) return at
    const group = families.indexOf(family(model))
    return listed.length + (group >= 0 ? group : families.length)
  }
  return caughtUp(listed, models)
    .map(withListedId)
    .toSorted((a, b) => place(a) - place(b) || (families.includes(family(a)) ? b.label.localeCompare(a.label, 'en', { numeric: true }) : 0))
}

/**
 * The shared list for an agent, cut to the models a key can use: what its provider's
 * `GET /models` (at `url`) lists. Default and aliases (ids without a dash, like Claude
 * Code's "opus") always stay. Null when the list can't be read: the key then shows the
 * shared list until the agent runs.
 */
export const modelsForKey = async (agentId: string, url: string, headers: Record<string, string> = {}): Promise<AgentModel[] | null> => {
  const [, ids] = await Promise.all([refreshModelList(), listedIds(url, headers)])
  const shared = listedModels(agentId)
  if (!shared || !ids) return null
  const usable = new Set(ids)
  const models = shared.filter((model) => !model.id || !model.id.includes('-') || usable.has(model.id))
  return models.some((model) => model.id) ? models : null
}
