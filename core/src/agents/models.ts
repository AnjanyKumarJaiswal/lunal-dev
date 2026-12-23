import type { AgentModel } from '@lunal/shared'

/**
 * An agent's models before it has run: from the model provider (what the
 * key can use), named and ordered with models.dev, the open registry
 * OpenCode itself reads, so the ids are the ones the agents take. Once an
 * agent runs, the list it reports itself replaces this one.
 */

const TIMEOUT_MS = 10_000
/** A picker, not a catalog: the newest this many. */
export const MAX_MODELS = 40
const REGISTRY_URL = 'https://models.dev/api.json'
const REGISTRY_FRESH_MS = 6 * 60 * 60_000

interface RegistryModel {
  id: string
  name?: string
  reasoning?: boolean
  tool_call?: boolean
  release_date?: string
  status?: string
}
type Registry = Record<string, { models?: Record<string, RegistryModel> }>

let registry: { at: number; data: Promise<Registry | null> } | undefined

/** models.dev, kept a few hours. Null when it can't be read (the lists then go without its names). */
const readRegistry = (): Promise<Registry | null> => {
  if (registry && Date.now() - registry.at < REGISTRY_FRESH_MS) return registry.data
  const data = fetch(REGISTRY_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    .then((response) => (response.ok ? (response.json() as Promise<Registry>) : null))
    .catch(() => null)
  registry = { at: Date.now(), data }
  // A failed read is tried again next time, not kept for hours.
  void data.then((value) => {
    if (!value && registry?.data === data) registry = undefined
  })
  return data
}

/** A provider's coding models in the registry (they can call tools, not retired), newest first. */
export const registryModels = async (provider: string) => {
  const models = Object.values((await readRegistry())?.[provider]?.models ?? {})
  return (
    models
      // OpenRouter's "~…-latest" aliases point at models listed anyway.
      .filter((model) => model.tool_call !== false && model.status !== 'deprecated' && !model.id.startsWith('~'))
      .sort((a, b) => (b.release_date ?? '').localeCompare(a.release_date ?? ''))
  )
}

/** Models that go by a provider's name of the agent's own. */
const REGISTRY_NAMES: Record<string, string> = { 'openai-codex': 'openai' }
/** Whose models agents list without a provider in front. */
const UNPREFIXED = ['openai', 'anthropic', 'google', 'moonshotai', 'alibaba']

/** When a model came out ("2026-12-01"), or undefined for one the registry doesn't have. */
const releasedOn = (registry: Registry, id: string) => {
  const slash = id.indexOf('/')
  if (slash > 0) {
    const provider = id.slice(0, slash)
    const own = registry[REGISTRY_NAMES[provider] ?? provider]?.models?.[id.slice(slash + 1)]
    if (own) return own.release_date
  }
  return UNPREFIXED.map((provider) => registry[provider]?.models?.[id]?.release_date).find(Boolean)
}

/**
 * A key's saved models with those its provider has added since: the ones that
 * came out after every model saved. Others it lists were there when the agent
 * reported its own, and left out by it, so they stay out. The first stays
 * first: it's the one a new chat starts on. Returns `saved` itself when
 * there's nothing to add.
 */
export const withNewer = async (saved: AgentModel[], listed: AgentModel[]): Promise<AgentModel[]> => {
  const registry = await readRegistry()
  if (!registry) return saved
  const newest = saved.reduce((latest, model) => {
    const date = releasedOn(registry, model.id) ?? ''
    return date > latest ? date : latest
  }, '')
  // Nothing to compare with: the agent's names aren't the registry's.
  if (!newest) return saved
  const known = new Set(saved.flatMap((model) => [model.id, model.label]))
  const added = listed.filter((model) => !known.has(model.id) && !known.has(model.label) && (releasedOn(registry, model.id) ?? '') > newest)
  return added.length ? [...saved.slice(0, 1), ...added, ...saved.slice(1)] : saved
}

export const toModel = (id: string, model: RegistryModel | undefined, prefix = ''): AgentModel => ({
  id: `${prefix}${id}`,
  label: model?.name || id,
  // Reasoning models take the agent's efforts; others none.
  ...(model?.reasoning === false && { efforts: [] }),
})

/** The ids a key can use, from an OpenAI-style `GET /models` (or Google's, whose names start models/). Null when it can't be read. */
export const listedIds = async (url: string, headers: Record<string, string>): Promise<string[] | null> => {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) return null
    const body = (await response.json()) as { data?: { id?: unknown }[]; models?: { name?: unknown }[] }
    if (body.models) return body.models.flatMap((model) => (typeof model.name === 'string' ? [model.name.replace(/^models\//, '')] : []))
    return (body.data ?? []).flatMap((model) => (typeof model.id === 'string' ? [model.id] : []))
  } catch {
    return null
  }
}

/**
 * A provider's models, as `<prefix><id>`: the registry's coding models the
 * key can use (all of them when the key's list can't be read), newest first.
 * Models the key lists that the registry doesn't know come after, when
 * `keepUnknown` (a provider's own catalog, like OpenCode Zen's).
 */
export const providerModels = async (
  provider: string,
  options: { prefix?: string; listUrl?: string; headers?: Record<string, string>; keepUnknown?: boolean } = {},
): Promise<AgentModel[] | null> => {
  const [known, listed] = await Promise.all([
    registryModels(provider),
    options.listUrl ? listedIds(options.listUrl, options.headers ?? {}) : Promise.resolve(null),
  ])
  if (options.listUrl && !listed) return null
  const usable = listed ? new Set(listed) : null
  const models = known.filter((model) => !usable || usable.has(model.id)).map((model) => toModel(model.id, model, options.prefix))
  if (options.keepUnknown && listed) {
    const named = new Set(known.map((model) => model.id))
    models.push(...listed.filter((id) => !named.has(id)).map((id) => toModel(id, undefined, options.prefix)))
  }
  return models.length ? models.slice(0, MAX_MODELS) : null
}

/**
 * A ChatGPT sign-in's Codex models, as Codex reads them for its /model list.
 * Null when they can't be read (the list then comes from Codex's first run).
 */
export const chatgptCodexModels = async (accessToken: string, accountId?: string): Promise<AgentModel[] | null> => {
  try {
    const response = await fetch('https://chatgpt.com/backend-api/codex/models?client_version=1.0.0', {
      headers: { authorization: `Bearer ${accessToken}`, ...(accountId && { 'chatgpt-account-id': accountId }) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) return null
    type Listed = {
      slug?: unknown
      display_name?: unknown
      description?: unknown
      visibility?: unknown
      priority?: unknown
      default_reasoning_level?: unknown
      supported_reasoning_levels?: { effort?: unknown }[]
    }
    const body = (await response.json()) as { models?: Listed[] }
    const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined)
    const models = (body.models ?? [])
      .filter((model) => text(model.slug) && model.visibility !== 'hide')
      .sort((a, b) => (Number(a.priority) || 0) - (Number(b.priority) || 0))
      .map((model): AgentModel => {
        const efforts = Array.isArray(model.supported_reasoning_levels)
          ? model.supported_reasoning_levels.flatMap((level) => text(level.effort) ?? [])
          : undefined
        return {
          id: text(model.slug)!,
          label: text(model.display_name) ?? text(model.slug)!,
          description: text(model.description),
          ...(efforts && { efforts }),
          ...(text(model.default_reasoning_level) && { defaultEffort: text(model.default_reasoning_level) }),
        }
      })
    return models.length ? models.slice(0, MAX_MODELS) : null
  } catch {
    return null
  }
}

/** Models for ChatGPT sign-ins stored by OpenCode or Pi, using their model ID prefix. */
export const planChatgptModels = async (content: string, provider: 'openai' | 'openai-codex'): Promise<AgentModel[] | null> => {
  try {
    const entry = (JSON.parse(content) as Record<string, { access?: unknown; accountId?: unknown }>)[provider]
    if (typeof entry?.access !== 'string' || !entry.access) return null
    const models = await chatgptCodexModels(entry.access, typeof entry.accountId === 'string' ? entry.accountId : undefined)
    return models?.map((model) => ({ ...model, id: `${provider}/${model.id}` })) ?? null
  } catch {
    return null
  }
}
