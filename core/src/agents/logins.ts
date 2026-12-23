import type { Credentials } from '../sandbox/types.js'
import { ProviderError } from '../sandbox/types.js'
import type { AgentRuntime } from './types.js'

/*
 * Subscription logins pasted whole: an agent's own login file, made by its
 * sign-in (`lunal-cli login <agent>`). Lunal writes it where the agent reads it,
 * in a folder of the key's own, and keeps the one the agent refreshes. Each
 * login goes in the key's usual field; its shape tells it from an API key.
 */

type Json = Record<string, unknown>

const parse = (value: string | undefined): Json | null => {
  if (!value?.trimStart().startsWith('{')) return null
  try {
    const parsed = JSON.parse(value) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Json) : null
  } catch {
    return null
  }
}

const text = (value: unknown) => (typeof value === 'string' && value ? value : null)

/** A login only its shape can be checked for: using it would refresh it, which cancels the copy it came from. */
const shapeCheck = (connector: string, isLogin: (value: string) => boolean, what: string) => async (value: string) => {
  if (!isLogin(value))
    throw new ProviderError('auth', `That isn’t ${what}: paste the whole line \`lunal-cli login ${connector}\` prints.`, connector)
}

// Codex: its auth.json after signing in with ChatGPT.

const codexAccount = (value: string | undefined) => {
  const tokens = parse(value)?.tokens as Json | undefined
  return tokens && text(tokens.refresh_token) ? text(tokens.account_id) : null
}

export const isCodexLogin = (value: string | undefined) => codexAccount(value) !== null

export const codexLogin: NonNullable<AgentRuntime['login']> = {
  content: (c) => (isCodexLogin(c.apiKey) ? c.apiKey! : null),
  file: 'auth.json',
  env: (home) => ({ CODEX_HOME: home }),
  update: (c, content) => (codexAccount(content) && codexAccount(content) === codexAccount(c.apiKey) ? { ...c, apiKey: content } : null),
}

export const verifyCodexLogin = shapeCheck('codex', isCodexLogin, 'a Codex login')

// Gemini: its oauth_creds.json after signing in with Google.

const geminiCreds = (value: string | undefined) => {
  const creds = parse(value)
  return creds && text(creds.refresh_token) && text(creds.access_token) ? creds : null
}

export const isGeminiLogin = (value: string | undefined) => geminiCreds(value) !== null

export const geminiLogin: NonNullable<AgentRuntime['login']> = {
  content: (c) => (isGeminiLogin(c.apiKey) ? c.apiKey! : null),
  file: '.gemini/oauth_creds.json',
  env: (home) => ({
    GEMINI_CLI_HOME: home,
    // Sign in with Google, from that file.
    GOOGLE_GENAI_USE_GCA: 'true',
    LUNAL_ACP_AUTH_METHOD: 'oauth-personal',
  }),
  update: (c, content) => {
    const before = geminiCreds(c.apiKey)
    const after = parse(content)
    if (!before || !after || !text(after.access_token)) return null
    // A refresh can leave Google's refresh token out of the file: it's still the same one.
    if (!text(after.refresh_token)) after.refresh_token = before.refresh_token
    else if (after.refresh_token !== before.refresh_token) return null
    return { ...c, apiKey: JSON.stringify(after) }
  },
}

export const verifyGeminiLogin = shapeCheck('gemini', isGeminiLogin, 'a Gemini login')

// OpenCode and Pi: an auth.json of plan sign-ins by provider, each {"type":"oauth","refresh":…}.

/**
 * A login file of plan sign-ins. Only the plans listed: not Claude's, which
 * Anthropic allows only in Claude Code.
 */
const planFile = (connector: string, plans: Record<string, string>, file: string, env: (home: string) => Record<string, string>) => {
  const signedIn = (value: string | undefined) => {
    const auth = parse(value)
    if (!auth) return null
    const entries = Object.entries(auth)
    const ok = entries.filter(
      ([provider, entry]) => provider in plans && (entry as Json | null)?.type === 'oauth' && text((entry as Json).refresh),
    )
    // Only plans Lunal takes, and at least one.
    return ok.length && ok.length === entries.length ? ok.map(([provider]) => provider).sort() : null
  }
  const isLogin = (value: string | undefined) => signedIn(value) !== null
  const login: NonNullable<AgentRuntime['login']> = {
    content: (c) => (isLogin(c.apiKey) ? c.apiKey! : null),
    file,
    env,
    update: (c, content) => {
      const before = signedIn(c.apiKey)
      const after = signedIn(content)
      return before && after && before.join() === after.join() ? { ...c, apiKey: content } : null
    },
  }
  const names = Object.values(plans).join(' or ')
  return { isLogin, login, verify: shapeCheck(connector, isLogin, `a ${names} sign-in`) }
}

export const opencodePlans = planFile(
  'opencode',
  { openai: 'ChatGPT', 'github-copilot': 'GitHub Copilot' },
  'opencode/auth.json',
  (home) => ({ XDG_DATA_HOME: home }),
)

export const piPlans = planFile('pi', { 'openai-codex': 'ChatGPT', 'github-copilot': 'GitHub Copilot' }, 'auth.json', (home) => ({
  PI_CODING_AGENT_DIR: home,
}))

/** What Settings shows for a key: the last 4 characters of a login's refresh token, like an API key's. */
export const loginHint = (credentials: Credentials) => {
  const value = credentials.apiKey ?? ''
  const refresh = /"refresh(?:_token)?"\s*:\s*"([^"]+)"/.exec(value)?.[1]
  return (refresh ?? value).slice(-4)
}

// Kimi Code: its sign-in (`kimi login`) keeps three files in its home. The token
// (credentials/kimi-code.json) is what refreshes; the device id it's bound to and
// the config naming its provider stay as they were. The CLI prints all three as one:
// {"kimi-code": token, "device_id": "…", "config_toml": "…"}.

const kimiBundle = (value: string | undefined) => {
  const bundle = parse(value)
  const token = bundle?.['kimi-code'] as Json | undefined
  if (!bundle || !token || typeof token !== 'object' || !text(token.refresh_token) || !text(bundle.device_id) || !text(bundle.config_toml))
    return null
  return { token, deviceId: bundle.device_id as string, config: bundle.config_toml as string }
}

export const isKimiLogin = (value: string | undefined) => kimiBundle(value) !== null

/** The account a Kimi token is for, from its access token (a JWT), when it says. */
const kimiAccount = (token: Json) => {
  const payload = text(token.access_token)?.split('.')[1]
  if (!payload) return null
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Json
    return text(claims.user_id) ?? text(claims.sub)
  } catch {
    return null
  }
}

export const kimiLogin: NonNullable<AgentRuntime['login']> = {
  content: (c) => {
    const bundle = kimiBundle(c.apiKey)
    return bundle ? JSON.stringify(bundle.token) : null
  },
  file: 'credentials/kimi-code.json',
  files: (c) => {
    const bundle = kimiBundle(c.apiKey)!
    return { device_id: bundle.deviceId, 'config.toml': bundle.config }
  },
  env: (home) => ({ KIMI_CODE_HOME: home }),
  update: (c, content) => {
    const bundle = parse(c.apiKey)
    const before = kimiBundle(c.apiKey)
    const after = parse(content)
    if (!bundle || !before || !after || !text(after.refresh_token)) return null
    const [was, now] = [kimiAccount(before.token), kimiAccount(after)]
    if (was && now && was !== now) return null
    return { ...c, apiKey: JSON.stringify({ ...bundle, 'kimi-code': after }) }
  },
}

export const verifyKimiLogin = shapeCheck('kimi', isKimiLogin, 'a Kimi sign-in')
