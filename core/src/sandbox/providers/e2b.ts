import {
  AuthenticationError,
  CommandExitError,
  InvalidArgumentError,
  NotFoundError,
  RateLimitError,
  Sandbox,
  TimeoutError,
} from 'e2b'
import { env } from '../../config/env.js'
import { machine, MACHINE_SPECS, sizeOptions, type Credentials, type MachineSize, type SandboxProvider, type SandboxState } from '../types.js'
import { statusToKind, truncateOutput, withProviderErrors } from '../util.js'

const BASE_TEMPLATE = 'base'

/**
 * E2B, and the clouds that run E2B's API on their own domain (Novita): the
 * same SDK, pointed at their domain with their key.
 */
interface E2bCloud {
  id: string
  name: string
  description: string
  website: string
  keysUrl: string
  keyPlaceholder: string
  /** Where its API lives, when it isn't E2B's own. */
  domain?: string
  /** A template with the daemon and desktop, tried first; the base image when the account can't start it. */
  desktopTemplate?: string
  /** The desktop template built at each machine size, where there are such (a template fixes CPU and memory). */
  sizeTemplates?: Partial<Record<MachineSize, string>>
  /** CPU and memory of its templates, and their list prices per hour. */
  machine: { cpus: number; memoryGB: number; perCpu: number; perGB: number }
  /** How long a sandbox may run at a stretch. */
  maxTimeoutMs: number
  snapshots: boolean
}

export const makeE2bProvider = (cloud: E2bCloud): SandboxProvider => {
  const ID = cloud.id
  const DESKTOP_TEMPLATE = cloud.desktopTemplate
  const SIZE_TEMPLATES = cloud.sizeTemplates ?? {}
  const sized = Object.keys(SIZE_TEMPLATES).length > 0
  /** Ours: the desktop template, or one of its sizes. */
  const isOurs = (template: string) => template === DESKTOP_TEMPLATE || Object.values(SIZE_TEMPLATES).includes(template)

  const classify = (error: unknown) => {
    if (error instanceof AuthenticationError) return 'auth'
    if (error instanceof NotFoundError) return 'not_found'
    if (error instanceof RateLimitError) return 'rate_limited'
    if (error instanceof TimeoutError) return 'timeout'
    if (error instanceof InvalidArgumentError) return 'invalid_request'
    return statusToKind((error as { status?: number })?.status)
  }

  const call = <T>(fn: () => Promise<T>) => withProviderErrors(ID, classify, fn)

  const opts = (credentials: Credentials) => ({ apiKey: credentials.apiKey, ...(cloud.domain && { domain: cloud.domain }) })

  // `connect` resumes a paused sandbox, so file/exec calls work after an idle pause.
  const connect = (credentials: Credentials, externalId: string) => Sandbox.connect(externalId, opts(credentials))


  const MAX_TIMEOUT_MS = cloud.maxTimeoutMs

  const provider: SandboxProvider = {
    info: {
      id: ID,
      name: cloud.name,
      description: cloud.description,
      website: cloud.website,
      keysUrl: cloud.keysUrl,
      fields: [{ key: 'apiKey', label: 'API key', secret: true, required: true, placeholder: cloud.keyPlaceholder }],
      primaryField: 'apiKey',
      templateLabel: 'Template',
      defaultTemplate: DESKTOP_TEMPLATE ?? BASE_TEMPLATE,
      capabilities: { portsAtCreate: false, pauseWhenIdle: true, snapshots: cloud.snapshots },
      // A template fixes CPU and memory: a size is one of our templates built at it, where they're built.
      sizes: sized
        ? sizeOptions(cloud.machine, (id) => (SIZE_TEMPLATES[id] ? MACHINE_SPECS[id] : 'Not available on E2B'))
        : [],
      ...(!sized && { fixedSize: machine(cloud.machine, cloud.machine.cpus, cloud.machine.memoryGB) }),
    },

    verify: (credentials) =>
      call(async () => {
        await Sandbox.list(opts(credentials)).nextItems()
      }),

    create: (credentials, input) =>
      call(async () => {
        const start = (template: string) =>
          Sandbox.create(template, {
            ...opts(credentials),
            metadata: input.labels,
            envs: input.env,
            timeoutMs: Math.min(input.timeoutMs, MAX_TIMEOUT_MS),
            // Paused sandboxes keep memory and disk, and wake on their next call or request.
            ...(input.pauseWhenIdle && { lifecycle: { onTimeout: 'pause' as const, autoResume: true } }),
          })
        // A snapshot is used like a template.
        if (input.snapshot) {
          const sandbox = await start(input.snapshot)
          return { externalId: sandbox.sandboxId, state: 'RUNNING' as const }
        }
        // Our desktop template stands for all its sizes: the one built at the size asked for.
        const asked = input.template || BASE_TEMPLATE
        const template = isOurs(asked) && input.size && SIZE_TEMPLATES[input.size] ? SIZE_TEMPLATES[input.size]! : asked
        try {
          const sandbox = await start(template)
          return { externalId: sandbox.sandboxId, state: 'RUNNING' as const }
        } catch (error) {
          // Our template may be out of reach for this account (say, more
          // memory than its plan allows): start from the base image instead.
          // A real problem fails again below.
          if (!isOurs(template) || error instanceof RateLimitError || error instanceof TimeoutError) throw error
          const sandbox = await start(BASE_TEMPLATE)
          return { externalId: sandbox.sandboxId, state: 'RUNNING' as const, template: BASE_TEMPLATE }
        }
      }),

    snapshot: (credentials, externalId) =>
      call(async () => (await Sandbox.createSnapshot(externalId, opts(credentials))).snapshotId),

    deleteSnapshot: (credentials, snapshotId) =>
      call(async () => {
        try {
          await Sandbox.deleteSnapshot(snapshotId, opts(credentials))
        } catch (error) {
          if (!(error instanceof NotFoundError)) throw error
        }
      }),

    getState: (credentials, externalId) =>
      call(async (): Promise<SandboxState> => {
        try {
          const info = await Sandbox.getInfo(externalId, opts(credentials))
          return info.state === 'paused' ? 'STOPPED' : 'RUNNING'
        } catch (error) {
          // E2B forgets sandboxes once they're killed or time out.
          if (error instanceof NotFoundError) return 'TERMINATED'
          throw error
        }
      }),

    exec: (credentials, externalId, input) =>
      call(async () => {
        const sandbox = await connect(credentials, externalId)
        try {
          const result = await sandbox.commands.run(input.command, {
            cwd: input.cwd,
            envs: input.env,
            timeoutMs: input.timeoutMs,
          })
          return { exitCode: result.exitCode, stdout: truncateOutput(result.stdout), stderr: truncateOutput(result.stderr) }
        } catch (error) {
          // A non-zero exit is a result, not a failure.
          if (error instanceof CommandExitError) {
            return { exitCode: error.exitCode, stdout: truncateOutput(error.stdout), stderr: truncateOutput(error.stderr) }
          }
          throw error
        }
      }),

    getPreviewUrl: (credentials, externalId, port) =>
      call(async () => {
        const sandbox = await connect(credentials, externalId)
        return {
          url: `https://${sandbox.getHost(port)}`,
          // Set when the project keeps sandbox links private.
          token: sandbox.trafficAccessToken,
          tokenHeader: 'e2b-traffic-access-token',
        }
      }),

    keepAwake: (credentials, externalId, timeoutMs) =>
      call(async () => {
        const ms = Math.min(timeoutMs, MAX_TIMEOUT_MS)
        // Connecting resumes it if paused, but only ever lengthens the timeout: set it exactly.
        const sandbox = await Sandbox.connect(externalId, { ...opts(credentials), timeoutMs: ms })
        await sandbox.setTimeout(ms)
      }),

    destroy: (credentials, externalId) =>
      call(async () => {
        // Resolves false (no throw) when the sandbox is already gone.
        await Sandbox.kill(externalId, opts(credentials))
      }),
  }

  if (!cloud.snapshots) {
    delete provider.snapshot
    delete provider.deleteSnapshot
  }
  return provider
}

export const e2bProvider = makeE2bProvider({
  id: 'e2b',
  name: 'E2B',
  description: 'Firecracker microVMs built for AI agents. Fast cold starts, custom templates.',
  website: 'https://e2b.dev',
  keysUrl: 'https://e2b.dev/dashboard?tab=keys',
  keyPlaceholder: 'e2b_…',
  // Our public template: the sandbox image, with the daemon.
  desktopTemplate: env.E2B_DESKTOP_TEMPLATE,
  sizeTemplates: env.E2B_SIZE_TEMPLATES as Partial<Record<MachineSize, string>>,
  // Ours: 2 CPU, 2 GB; E2B's base image: 2 CPU, 512 MB. List prices: $0.0504 per vCPU and $0.0162 per GiB, per hour.
  machine: { cpus: 2, memoryGB: env.E2B_DESKTOP_TEMPLATE ? 2 : 0.5, perCpu: 0.0504, perGB: 0.0162 },
  // E2B caps how long a sandbox runs at a stretch: 1 hour on Hobby (24 on Pro).
  maxTimeoutMs: 60 * 60_000,
  snapshots: true,
})

/** Novita's agent sandboxes: E2B's API on Novita's cloud. The daemon is installed at start. */
export const novitaProvider = makeE2bProvider({
  id: 'novita',
  name: 'Novita',
  description: 'E2B-compatible sandboxes on Novita’s cloud, which pause and resume with memory.',
  website: 'https://novita.ai/sandbox',
  keysUrl: 'https://novita.ai/settings/key-management',
  keyPlaceholder: 'sk_…',
  domain: 'sandbox.novita.ai',
  // The base template, 2 vCPU and 4 GB, lists at about $0.117 an hour (Novita doesn't split it by CPU and memory).
  machine: { cpus: 2, memoryGB: 4, perCpu: 0.0425, perGB: 0.008 },
  maxTimeoutMs: 60 * 60_000,
  snapshots: false,
})
