import { claudePlanLimits, type AgentLimits, type LimitWindow } from '@lunal/shared'

/*
 * Reading an account's usage limits straight from the provider, where it has
 * an endpoint for them, so Settings can show them without running the agent.
 * Agents also report limits during runs; both end up on the agent key. All of
 * these are best-effort: null when the provider won't say.
 */

const TIMEOUT_MS = 10_000
type Json = Record<string, unknown>

const percent = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : null)
const time = (value: unknown) => {
  const ms = typeof value === 'string' ? Date.parse(value) : typeof value === 'number' ? value : NaN
  return Number.isFinite(ms) ? ms : undefined
}

const getJson = async (url: string, headers: Record<string, string>): Promise<Json | null> => {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
    return res.ok ? ((await res.json()) as Json) : null
  } catch {
    return null
  }
}

/**
 * A Claude subscription's 5-hour and weekly limits, from the headers of a
 * one-token message. For tokens from `claude setup-token`, which the usage
 * endpoint refuses (they lack its user:profile scope). Spends one token.
 */
const claudeHeaderLimits = async (token: string): Promise<AgentLimits | null> => {
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'anthropic-beta': 'oauth-2025-04-20',
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 1,
        system: "You are Claude Code, Anthropic's official CLI for Claude.",
        messages: [{ role: 'user', content: '.' }],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    await res.body?.cancel()
    const header = (name: string) => res.headers.get(`anthropic-ratelimit-unified-${name}`)
    const windows: LimitWindow[] = []
    for (const [key, id, label] of [
      ['5h', 'five_hour', '5-hour'],
      ['7d', 'weekly', 'Weekly'],
    ] as const) {
      const used = Number(header(`${key}-utilization`))
      const reset = Number(header(`${key}-reset`))
      if (header(`${key}-utilization`) === null || !Number.isFinite(used)) continue
      windows.push({
        id,
        label,
        usedPercent: Math.max(0, Math.min(100, used * 100)),
        resetsAt: Number.isFinite(reset) && reset > 0 ? reset * 1000 : undefined,
      })
    }
    if (!windows.length) return null
    return { windows, blocked: header('status') === 'rejected', at: Date.now() }
  } catch {
    return null
  }
}

/** A Claude subscription's 5-hour and weekly limits (what Claude Code's /usage shows). Not for API keys: they have none. */
export const claudeLimits = async (token: string): Promise<AgentLimits | null> => {
  if (!token.startsWith('sk-ant-oat')) return null
  const body = await getJson('https://api.anthropic.com/api/oauth/usage', {
    authorization: `Bearer ${token}`,
    'anthropic-beta': 'oauth-2025-04-20',
  })
  const limits = claudePlanLimits(body)
  if (!body || !limits) return claudeHeaderLimits(token)
  const extra = body.extra_usage as Json | null | undefined
  const credits =
    extra?.is_enabled && typeof extra.used_credits === 'number' && typeof extra.monthly_limit === 'number'
      ? `$${(extra.used_credits / 100).toFixed(2)} of $${(extra.monthly_limit / 100).toFixed(2)} extra usage`
      : undefined
  return { ...limits, credits }
}

const COPILOT_QUOTAS: [key: string, id: string, label: string][] = [
  ['premium_interactions', 'premium', 'Premium requests'],
  ['chat', 'chat', 'Chat'],
]

/** A Copilot plan's monthly premium-request allowance. */
export const copilotLimits = async (token: string): Promise<AgentLimits | null> => {
  const body = await getJson('https://api.github.com/copilot_internal/user', {
    authorization: `token ${token}`,
    accept: 'application/json',
  })
  const quotas = body?.quota_snapshots as Json | undefined
  if (!body || !quotas) return null
  const resetsAt = time(body.quota_reset_date)
  const windows: LimitWindow[] = []
  for (const [key, id, label] of COPILOT_QUOTAS) {
    const quota = quotas[key] as Json | undefined
    const remaining = percent(quota?.percent_remaining)
    if (!quota || quota.unlimited === true || remaining === null) continue
    windows.push({ id, label, usedPercent: 100 - remaining, resetsAt })
  }
  const plan = typeof body.copilot_plan === 'string' ? body.copilot_plan : undefined
  return windows.length ? { plan, windows, at: Date.now() } : null
}

/** A ChatGPT window's name from its length: 5-hour, weekly, monthly, or its own. */
const chatgptWindow = (raw: unknown): LimitWindow | null => {
  const window = raw as Json | null | undefined
  const used = percent(window?.used_percent)
  if (!window || used === null) return null
  const minutes = Math.round((Number(window.limit_window_seconds) || 0) / 60)
  const [id, label] =
    minutes === 300
      ? ['five_hour', '5-hour']
      : minutes === 10_080
        ? ['weekly', 'Weekly']
        : minutes === 43_200
          ? ['monthly', 'Monthly']
          : [`${minutes}m`, minutes % 1440 === 0 ? `${minutes / 1440}-day` : `${Math.round(minutes / 60)}-hour`]
  const resetAt = Number(window.reset_at)
  return { id, label, usedPercent: used, resetsAt: Number.isFinite(resetAt) && resetAt > 0 ? resetAt * 1000 : undefined }
}

/**
 * A ChatGPT plan's Codex limits (what Codex's /status shows): the short and
 * long windows a paid plan has, or the free plan's monthly one.
 */
export const chatgptLimits = async (accessToken: string, accountId?: string): Promise<AgentLimits | null> => {
  const body = await getJson('https://chatgpt.com/backend-api/wham/usage', {
    authorization: `Bearer ${accessToken}`,
    ...(accountId ? { 'chatgpt-account-id': accountId } : {}),
    'user-agent': 'codex_cli_rs',
  })
  const rate = body?.rate_limit as Json | null | undefined
  if (!body || !rate) return null
  const windows = [chatgptWindow(rate.primary_window), chatgptWindow(rate.secondary_window)].filter((w): w is LimitWindow => w !== null)
  const credits = body.credits as Json | null | undefined
  const balance = credits?.unlimited
    ? 'Unlimited credits'
    : credits?.has_credits && credits.balance
      ? `${String(credits.balance)} credits left`
      : undefined
  if (!windows.length && !balance) return null
  const plan = typeof body.plan_type === 'string' ? body.plan_type : undefined
  return { plan, windows, credits: balance, blocked: rate.limit_reached === true, at: Date.now() }
}

/** A Codex login (auth.json): its ChatGPT plan's limits. */
export const codexLoginLimits = (content: string) => {
  try {
    const tokens = (JSON.parse(content) as Json).tokens as Json | undefined
    return typeof tokens?.access_token === 'string'
      ? chatgptLimits(tokens.access_token, tokens.account_id as string | undefined)
      : Promise.resolve(null)
  } catch {
    return Promise.resolve(null)
  }
}

/**
 * An OpenCode or Pi login (auth.json, one entry per provider): the limits of
 * the plan it signs in to, ChatGPT or Copilot.
 */
export const planLoginLimits = async (content: string): Promise<AgentLimits | null> => {
  let bundle: Record<string, Json>
  try {
    bundle = JSON.parse(content) as Record<string, Json>
  } catch {
    return null
  }
  const chatgpt = bundle.openai ?? bundle['openai-codex']
  if (typeof chatgpt?.access === 'string') {
    const limits = await chatgptLimits(chatgpt.access, chatgpt.accountId as string | undefined)
    if (limits) return limits
  }
  // Copilot keeps the GitHub token as `refresh`; the access token is Copilot's own.
  const copilot = bundle['github-copilot']
  if (typeof copilot?.refresh === 'string') return copilotLimits(copilot.refresh)
  return null
}
