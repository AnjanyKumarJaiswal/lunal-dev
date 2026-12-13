import { AuthenticationError, HopxError, RateLimitError, Sandbox } from '@hopx-ai/sdk'
import { type Credentials, type SandboxProvider, type SandboxState } from '../types.js'
import { statusToKind, truncateOutput, withProviderErrors } from '../util.js'

/*
 * HOPX: Firecracker microVMs from templates, with a simple create / run /
 * kill API. A sandbox lives for its timeout and is then removed, so this one
 * doesn't pause when idle. The template fixes its size; the daemon is
 * installed at start.
 */

const ID = 'hopx'
const BASE_TEMPLATE = 'code-interpreter'
/** HOPX keeps a sandbox at most this long. */
const MAX_TIMEOUT_S = 24 * 60 * 60

const classify = (error: unknown) => {
  if (error instanceof AuthenticationError) return 'auth'
  if (error instanceof RateLimitError) return 'rate_limited'
  if (error instanceof HopxError) return statusToKind(error.statusCode)
  return statusToKind((error as { status?: number })?.status)
}

const call = <T>(fn: () => Promise<T>) => withProviderErrors(ID, classify, fn)

const connect = (credentials: Credentials, externalId: string) => Sandbox.connect(externalId, credentials.apiKey)

const isGone = (error: unknown) => error instanceof HopxError && (error.statusCode === 404 || error.statusCode === 410)

const toState = (status: string): SandboxState => {
  switch (status) {
    case 'running':
    case 'active':
    case 'healthy':
      return 'RUNNING'
    case 'paused':
      return 'STOPPED'
    case 'stopped':
    case 'killed':
    case 'deleted':
      return 'TERMINATED'
    case 'error':
    case 'failed':
      return 'ERROR'
    default:
      return 'STARTING'
  }
}

export const hopxProvider: SandboxProvider = {
  info: {
    id: ID,
    name: 'HOPX',
    description: 'Firecracker microVMs from templates, up in about 100 ms.',
    website: 'https://hopx.ai',
    keysUrl: 'https://console.hopx.dev',
    fields: [{ key: 'apiKey', label: 'API key', secret: true, required: true }],
    primaryField: 'apiKey',
    templateLabel: 'Template',
    defaultTemplate: BASE_TEMPLATE,
    capabilities: { portsAtCreate: false, pauseWhenIdle: false, snapshots: false },
    // The template picks the size.
    sizes: [],
    beta: true,
  },

  verify: (credentials) =>
    call(async () => {
      // A sandbox that doesn't exist: a good key gets 404, a bad one 401.
      try {
        await Sandbox.connect('lunal-key-check', credentials.apiKey)
      } catch (error) {
        if (!isGone(error)) throw error
      }
    }),

  create: (credentials, input) =>
    call(async () => {
      const sandbox = await Sandbox.create({
        apiKey: credentials.apiKey,
        template: input.snapshot || input.template || BASE_TEMPLATE,
        envVars: input.env,
        timeoutSeconds: Math.min(Math.ceil(input.timeoutMs / 1000), MAX_TIMEOUT_S),
        internetAccess: true,
      })
      return { externalId: sandbox.sandboxId, state: 'RUNNING' as const }
    }),

  getState: (credentials, externalId) =>
    call(async () => {
      try {
        return toState((await (await connect(credentials, externalId)).getInfo()).status)
      } catch (error) {
        if (isGone(error)) return 'TERMINATED'
        throw error
      }
    }),

  exec: (credentials, externalId, input) =>
    call(async () => {
      const sandbox = await connect(credentials, externalId)
      const result = await sandbox.commands.run(input.command, {
        timeout: Math.ceil(input.timeoutMs / 1000),
        env: input.env,
        workingDir: input.cwd ?? '/',
      })
      return { exitCode: result.exit_code, stdout: truncateOutput(result.stdout ?? ''), stderr: truncateOutput(result.stderr ?? '') }
    }),

  // Hopx doesn't pause on its own: Lunal pauses it when it's idle (memory and all) and this brings it back.
  keepAwake: (credentials, externalId, timeoutMs) =>
    call(async () => {
      // Connecting resumes a paused sandbox.
      const sandbox = await connect(credentials, externalId)
      await sandbox.setTimeout(Math.min(Math.ceil(timeoutMs / 1000), MAX_TIMEOUT_S))
    }),

  pause: (credentials, externalId) =>
    call(async () => {
      const sandbox = await connect(credentials, externalId)
      if ((await sandbox.getInfo()).status !== 'paused') await sandbox.pause()
    }),

  destroy: (credentials, externalId) =>
    call(async () => {
      try {
        await (await connect(credentials, externalId)).kill()
      } catch (error) {
        if (!isGone(error)) throw error
      }
    }),
}
