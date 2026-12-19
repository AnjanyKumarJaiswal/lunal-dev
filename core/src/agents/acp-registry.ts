import type { Credentials } from '../sandbox/types.js'
import { ProviderError } from '../sandbox/types.js'
import { verifyByRequest } from './verify.js'
import { REGISTRY_SNAPSHOT } from './acp-registry-snapshot.js'
import type { AgentDefinition, AgentRuntime } from './types.js'

/*
 * The public ACP registry (agentclientprotocol.com): agents that speak ACP,
 * each with how to get it: an npm package (npx), a Python one (uvx), or an
 * archive per platform. "ACP Registry" runs any of them; agents we name
 * ourselves (Antigravity) can come from it too. The daemon runs whichever
 * through its ACP driver, on the command the run's environment carries.
 */

export const REGISTRY_URL = 'https://cdn.agentclientprotocol.com/registry/v1/latest/registry.json'
const REFRESH_MS = 60 * 60_000
/** After a failed fetch, wait this long before trying again (the copy we have keeps serving). */
const RETRY_MS = 60_000
/** Sandboxes are Linux on x86-64. */
export const PLATFORMS = ['linux-x86_64', 'linux-x86_64-musl']
/** The environment variable that carries the command to the daemon. */
export const ACP_COMMAND_ENV = 'LUNAL_ACP_COMMAND'

interface Launch {
  args?: string[]
  env?: Record<string, string>
}
export interface RegistryAgent {
  id: string
  name: string
  version: string
  description?: string
  website?: string
  repository?: string
  distribution: {
    npx?: Launch & { package: string }
    uvx?: Launch & { package: string }
    binary?: Record<string, Launch & { archive: string; cmd: string }>
  }
}

export const runnable = (agent: RegistryAgent) =>
  Boolean(agent.distribution.npx || agent.distribution.uvx || PLATFORMS.some((platform) => agent.distribution.binary?.[platform]))

const toOptions = (list: RegistryAgent[]) => list.map((agent) => ({ value: agent.id, label: agent.name }))

/** Starts from the copy shipped with the server, so the list is there before any fetch. */
let agents: RegistryAgent[] = REGISTRY_SNAPSHOT.filter(runnable)
let fetchedAt = 0
let loading: Promise<void> | null = null

/**
 * Fetches the registry when it's older than an hour; keeps the copy it has if that fails, and
 * waits a minute before trying again. Never needed for the agent list: that serves what it has.
 */
export const refreshAcpRegistry = () =>
  Date.now() - fetchedAt < REFRESH_MS
    ? Promise.resolve()
    : (loading ??= (async () => {
        try {
          const res = await fetch(REGISTRY_URL, { signal: AbortSignal.timeout(10_000) })
          if (!res.ok) throw new Error(`registry ${res.status}`)
          const body = (await res.json()) as { agents?: RegistryAgent[] }
          const fetched = (body.agents ?? []).filter(runnable)
          if (!fetched.length) throw new Error('registry listed no agents')
          agents = fetched
          fetchedAt = Date.now()
          acpRegistry.info.fields[0]!.options = toOptions(agents)
        } catch (error) {
          fetchedAt = Date.now() - REFRESH_MS + RETRY_MS
          console.warn('ACP registry fetch failed:', error)
        } finally {
          loading = null
        }
      })())

export const findRegistryAgent = (id: string) => agents.find((agent) => agent.id === id)

const requireRegistryAgent = (id: string | undefined) => {
  const agent = id ? findRegistryAgent(id) : undefined
  if (!agent) throw new Error(`“${id ?? ''}” isn’t in the ACP registry (any more).`)
  return agent
}

const quote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`

/** Where an agent's version lives in the sandbox, with a marker once it's installed. */
const home = (agent: RegistryAgent) => `$HOME/.lunal/acp/${agent.id}/${agent.version}`

/** How to install an agent, check it's installed, and run it, in a sandbox. */
export const launchOf = (agent: RegistryAgent) => {
  const dir = home(agent)
  const { npx, uvx, binary } = agent.distribution
  const built = PLATFORMS.map((platform) => binary?.[platform]).find(Boolean)
  if (built) {
    const cmd = built.cmd.replace(/^\.\//, '')
    return {
      installed: `test -f "${dir}/.ok"`,
      install: [
        `set -e; d="${dir}"; rm -rf "$d"; mkdir -p "$d"; cd "$d"`,
        `curl -fsSL ${quote(built.archive)} -o .pkg`,
        `case ${quote(built.archive)} in *.zip) unzip -qo .pkg ;; *) tar -xf .pkg ;; esac`,
        `rm -f .pkg; chmod +x ${quote(cmd)}; touch .ok`,
      ].join('; '),
      // Through sh so $HOME expands.
      command: ['sh', '-c', `exec "${dir}/${cmd}" "$@"`, 'sh', ...(built.args ?? [])],
      env: built.env ?? {},
    }
  }
  if (npx) {
    return {
      installed: `test -f "${dir}/.ok"`,
      install: `set -e; mkdir -p "${dir}"; npm cache add ${quote(npx.package)} --loglevel=error; touch "${dir}/.ok"`,
      command: ['npx', '-y', npx.package, ...(npx.args ?? [])],
      env: npx.env ?? {},
    }
  }
  const python = uvx!
  const tool = python.package.split(/[=<>@~! ]/)[0]!
  return {
    installed: `test -f "${dir}/.ok"`,
    install: [
      `set -e; mkdir -p "${dir}"`,
      `command -v uvx >/dev/null 2>&1 || curl -LsSf https://astral.sh/uv/install.sh | sh`,
      `PATH="$HOME/.local/bin:$PATH" uvx --from ${quote(python.package)} ${quote(tool)} --help >/dev/null 2>&1 || true`,
      `touch "${dir}/.ok"`,
    ].join('; '),
    command: ['uvx', '--from', python.package, tool, ...(python.args ?? [])],
    env: python.env ?? {},
  }
}

/** Extra variables from the user, one KEY=value per line (or separated by spaces). */
const parseEnv = (text: string | undefined) =>
  Object.fromEntries(
    (text ?? '')
      .split(/[\s]+/)
      .map((pair) => pair.trim())
      .filter((pair) => /^[A-Za-z_][A-Za-z0-9_]*=/.test(pair))
      .map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]),
  )

/** The runtime for a registry agent, given how to find it from the credentials. */
export const registryRuntime = (
  pick: (c: Credentials) => string | undefined,
  extraEnv: (c: Credentials) => Record<string, string>,
  /** Something else the agent needs in the sandbox: a check that it's there, and how to make it. */
  setup?: { check: string; run: string },
): AgentRuntime => {
  const launch = (c: Credentials) => launchOf(requireRegistryAgent(pick(c)))
  return {
    kind: 'acp',
    command: 'sh',
    prepare: refreshAcpRegistry,
    installed: (c) => (setup ? `${setup.check} && ${launch(c).installed}` : launch(c).installed),
    install: (c) => (setup ? `${setup.run}; ${launch(c).install}` : launch(c).install),
    env: (c) => {
      const { command, env } = launch(c)
      return { ...env, ...extraEnv(c), [ACP_COMMAND_ENV]: JSON.stringify(command) }
    },
  }
}

export const acpRegistry: AgentDefinition = {
  info: {
    id: 'acp-registry',
    name: 'ACP Registry',
    description: 'Any agent from the public ACP registry. Give it the keys it needs as KEY=value.',
    website: 'https://agentclientprotocol.com/registry',
    keysUrl: 'https://agentclientprotocol.com/registry',
    fields: [
      { key: 'agent', label: 'Agent', secret: false, required: true, options: toOptions(agents) },
      {
        key: 'env',
        label: 'Environment',
        secret: true,
        required: false,
        placeholder: 'API_KEY=…',
        help: 'The keys the agent signs in with, as KEY=value, separated by spaces.',
      },
    ],
    primaryField: 'env',
    modelPlaceholder: '',
    models: [{ id: '', label: 'Default' }],
    efforts: [],
  },
  runtime: registryRuntime((c) => c.agent, (c) => parseEnv(c.env)),
  verify: async (c) => {
    await refreshAcpRegistry()
    if (!c.agent || !findRegistryAgent(c.agent)) throw new ProviderError('auth', 'Pick an agent from the ACP registry.', 'acp-registry')
  },
}

/** Google's Antigravity, from the registry, signed in with a Gemini API key. */
export const antigravity: AgentDefinition = {
  info: {
    id: 'antigravity',
    name: 'Antigravity',
    description: 'Google’s coding agent. Use a Gemini API key.',
    website: 'https://antigravity.google',
    keysUrl: 'https://aistudio.google.com/apikey',
    fields: [{ key: 'apiKey', label: 'API key', secret: true, required: true, placeholder: 'AIza…' }],
    primaryField: 'apiKey',
    modelPlaceholder: '',
    models: [{ id: '', label: 'Default' }],
    efforts: [],
  },
  runtime: registryRuntime(
    () => 'antigravity-acp',
    (c) => ({ GEMINI_API_KEY: c.apiKey!, AGY_CLI_DISABLE_AUTO_UPDATE: 'true', AGY_ACP_FORCE_FILE_STORAGE: '1' }),
    // Signs in with the key rather than a Google account.
    {
      check: 'test -f "$HOME/.gemini/antigravity-acp/settings.json"',
      run: `mkdir -p "$HOME/.gemini/antigravity-acp" && printf '%s' '{"auth":{"type":"gemini-api-key"}}' > "$HOME/.gemini/antigravity-acp/settings.json"`,
    },
  ),
  verify: (c) => verifyByRequest('antigravity', `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=${encodeURIComponent(c.apiKey!)}`),
}
