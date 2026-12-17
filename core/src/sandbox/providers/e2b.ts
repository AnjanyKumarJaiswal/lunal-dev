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
import { MACHINE_SPECS, sizeOptions, type Credentials, type MachineSize, type SandboxProvider, type SandboxState } from '../types.js'
import { statusToKind, truncateOutput, withProviderErrors } from '../util.js'
import { E2B_TEMPLATE_SIZE } from './e2b-template.js'

const BASE_TEMPLATE = 'base'

/** E2B, or a cloud that runs E2B's API on its own domain: the same SDK, pointed at its domain with its key. */
interface E2bCloud {
  id: string
  name: string
  description: string
  website: string
  keysUrl: string
  keyPlaceholder: string
  /** Where its API lives, when it isn't E2B's own. */
  domain?: string
  /**
   * Our template, with the daemon and desktop: a resizable one, which each
   * sandbox sizes at create. Tried first; the base image when the account
   * can't start it.
   */
  desktopTemplate?: string
  /** Whether our template is resizable; otherwise it has its default size (E2B_TEMPLATE_SIZE). */
  resizable?: boolean
  /** CPU and memory of the base image (a fixed size). */
  machine: { cpus: number; memoryGB: number }
  /** How long a sandbox may run at a stretch. */
  maxTimeoutMs: number
  snapshots: boolean
}

export const makeE2bProvider = (cloud: E2bCloud): SandboxProvider => {
  const ID = cloud.id
  const DESKTOP_TEMPLATE = cloud.desktopTemplate
  const MAX_MEMORY_GB = E2B_TEMPLATE_SIZE.maxMemoryMB / 1024
  const resizable = !!DESKTOP_TEMPLATE && !!cloud.resizable
  /** A size on our resizable template: its CPUs, and its memory up to the template's maximum. */
  const sizeOn = (size: MachineSize) => {
    const spec = MACHINE_SPECS[size]
    if (spec.cpus > E2B_TEMPLATE_SIZE.maxCpuCount) return `Over E2B's ${E2B_TEMPLATE_SIZE.maxCpuCount} CPU limit`
    return { cpus: spec.cpus, memoryGB: Math.min(spec.memoryGB, MAX_MEMORY_GB) }
  }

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
      // A resizable template: every size that fits it. Otherwise one fixed size: our template's, or the base image's.
      sizes: resizable ? sizeOptions(sizeOn) : [],
      ...(!resizable && {
        fixedSize: DESKTOP_TEMPLATE
          ? { cpus: E2B_TEMPLATE_SIZE.cpuCount, memoryGB: E2B_TEMPLATE_SIZE.memoryMB / 1024 }
          : { cpus: cloud.machine.cpus, memoryGB: cloud.machine.memoryGB },
      }),
    },

    verify: (credentials) =>
      call(async () => {
        await Sandbox.list(opts(credentials)).nextItems()
      }),

    create: (credentials, input) =>
      call(async () => {
        const start = (template: string, size?: { cpus: number; memoryGB: number }) =>
          Sandbox.create(template, {
            ...opts(credentials),
            ...(size && { cpuCount: size.cpus, memoryMB: size.memoryGB * 1024 }),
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
        const template = input.template || BASE_TEMPLATE
        const ours = !!DESKTOP_TEMPLATE && template === DESKTOP_TEMPLATE
        // Our template takes the size asked for; any other template has its own.
        const asked = ours && resizable && input.size ? sizeOn(input.size) : undefined
        const size = typeof asked === 'object' ? asked : undefined
        try {
          const sandbox = await start(template, size)
          return { externalId: sandbox.sandboxId, state: 'RUNNING' as const }
        } catch (error) {
          if (!ours || error instanceof RateLimitError || error instanceof TimeoutError) throw error
          // The account can't size it (no resizable templates, or more than its plan allows): its default size.
          if (size) {
            try {
              const sandbox = await start(template)
              return { externalId: sandbox.sandboxId, state: 'RUNNING' as const }
            } catch {
              // On to the base image.
            }
          }
          // Our template may be out of reach for this account altogether: the base image. A real problem fails again here.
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

    // Only for a project that keeps sandbox links public: a private one's token goes in a header.
    getBrowserUrl: (credentials, externalId, port) =>
      call(async () => {
        const sandbox = await connect(credentials, externalId)
        return sandbox.trafficAccessToken ? null : { url: `https://${sandbox.getHost(port)}` }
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
  resizable: env.E2B_TEMPLATE_RESIZABLE,
  // E2B's base image: 2 CPU, 512 MB.
  machine: { cpus: 2, memoryGB: 0.5 },
  // E2B caps how long a sandbox runs at a stretch: 1 hour on Hobby (24 on Pro).
  maxTimeoutMs: 60 * 60_000,
  snapshots: true,
})
