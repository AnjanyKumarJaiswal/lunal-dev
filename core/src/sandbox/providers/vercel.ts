import { APIError, Sandbox, Snapshot } from '@vercel/sandbox'
import { env } from '../../config/env.js'
import { sizeOptions, type Credentials, type MachineSize, type SandboxProvider, type SandboxState } from '../types.js'
import { statusToKind, truncateOutput, withProviderErrors } from '../util.js'

const ID = 'vercel'
const DEFAULT_RUNTIME = 'node24'
/** Our sandbox image, with the daemon. */
const DEFAULT_IMAGE = env.SANDBOX_IMAGE
/** Vercel's cap on a single session; longer requests are clamped. */
const MAX_TIMEOUT_MS = 5 * 60 * 60_000

const classify = (error: unknown) =>
  error instanceof APIError ? statusToKind(error.response.status) : undefined

const call = <T>(fn: () => Promise<T>) => withProviderErrors(ID, classify, fn)

const auth = (credentials: Credentials) => ({
  token: credentials.token,
  teamId: credentials.teamId,
  projectId: credentials.projectId,
})

const toState = (status: string): SandboxState => {
  switch (status) {
    case 'pending':
      return 'STARTING'
    case 'running':
      return 'RUNNING'
    case 'stopping':
    case 'stopped':
    case 'snapshotting':
      return 'STOPPED'
    case 'failed':
    case 'aborted':
      return 'ERROR'
    default:
      return 'STARTING'
  }
}

const isNotFound = (error: unknown) => error instanceof APIError && error.response.status === 404

/** vCPUs by size: Vercel gives 2 GB of memory per vCPU, and up to 8 vCPUs. */
const VCPUS: Partial<Record<MachineSize, number>> = { xsmall: 1, small: 2, medium: 4, large: 8 }

/** Vercel sandboxes are addressed by name; `resume` restarts a stopped one. */
/** The largest sandbox on each Vercel plan (vercel.com/docs/sandbox/pricing). */
const PLAN_LIMITS: Record<string, { maxCpus: number; maxMemoryGB: number }> = {
  hobby: { maxCpus: 4, maxMemoryGB: 8 },
  pro: { maxCpus: 8, maxMemoryGB: 16 },
  enterprise: { maxCpus: 32, maxMemoryGB: 64 },
}

const get = (credentials: Credentials, externalId: string, resume = true) =>
  Sandbox.get({ ...auth(credentials), name: externalId, resume })

/** Treats anything containing a `/` as an image, otherwise a managed runtime (node24, python3.13, …). */
const source = (template: string | undefined) =>
  template?.includes('/') ? { image: template } : { runtime: template || DEFAULT_RUNTIME }

export const vercelProvider: SandboxProvider = {
  info: {
    id: ID,
    name: 'Vercel Sandbox',
    description: 'Firecracker microVMs on Vercel, with Node and Python runtimes and persistent sandboxes.',
    website: 'https://vercel.com/docs/vercel-sandbox',
    keysUrl: 'https://vercel.com/account/settings/tokens',
    fields: [
      { key: 'token', label: 'Access token', secret: true, required: true },
      { key: 'teamId', label: 'Team ID', secret: false, required: true, placeholder: 'team_…' },
      {
        key: 'projectId',
        label: 'Project ID',
        secret: false,
        required: true,
        placeholder: 'prj_…',
        help: 'Sandboxes are billed to this project.',
      },
    ],
    primaryField: 'token',
    templateLabel: 'Runtime or image',
    defaultTemplate: DEFAULT_IMAGE,
    capabilities: { portsAtCreate: true, pauseWhenIdle: false, snapshots: true },
    sizes: sizeOptions((id) => {
      const vcpus = VCPUS[id]
      return vcpus ? { cpus: vcpus, memoryGB: vcpus * 2 } : 'Max 8 CPU'
    }),
  },

  // Vercel's API names the team's plan; each plan's largest sandbox is published.
  sizeLimits: async (credentials) => {
    const response = await fetch(`https://api.vercel.com/v2/teams/${encodeURIComponent(credentials.teamId!)}`, {
      headers: { authorization: `Bearer ${credentials.token}` },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) return { maxCpus: null, maxMemoryGB: null }
    const team = (await response.json()) as { billing?: { plan?: string } | null }
    return PLAN_LIMITS[team.billing?.plan ?? ''] ?? { maxCpus: null, maxMemoryGB: null }
  },

  verify: (credentials) =>
    call(async () => {
      await Sandbox.list({ ...auth(credentials), limit: 1 })
    }),

  create: (credentials, input) =>
    call(async () => {
      const sandbox = await Sandbox.create({
        ...auth(credentials),
        ...(input.snapshot
          ? { source: { type: 'snapshot' as const, snapshotId: input.snapshot } }
          : source(input.template || DEFAULT_IMAGE)),
        ...(input.size && VCPUS[input.size] && { resources: { vcpus: VCPUS[input.size]! } }),
        // Our id makes the name unique within the project and traceable back to us.
        name: `lunal-${input.sandboxId}`,
        env: input.env,
        tags: input.labels,
        ports: input.ports,
        timeout: Math.min(input.timeoutMs, MAX_TIMEOUT_MS),
      })
      return { externalId: sandbox.name, state: toState(sandbox.status) }
    }),

  snapshot: (credentials, externalId) =>
    call(async () => {
      // Kept until deleted: it backs every new task in the environment.
      const snapshot = await (await get(credentials, externalId)).snapshot({ expiration: 0 })
      return snapshot.snapshotId
    }),

  deleteSnapshot: (credentials, snapshotId) =>
    call(async () => {
      try {
        await (await Snapshot.get({ ...auth(credentials), snapshotId })).delete()
      } catch (error) {
        if (!isNotFound(error)) throw error
      }
    }),

  getState: (credentials, externalId) =>
    call(async () => {
      try {
        return toState((await get(credentials, externalId, false)).status)
      } catch (error) {
        if (isNotFound(error)) return 'TERMINATED'
        throw error
      }
    }),

  exec: (credentials, externalId, input) =>
    call(async () => {
      const sandbox = await get(credentials, externalId)
      const signal = AbortSignal.timeout(input.timeoutMs)
      const result = await sandbox.runCommand({
        cmd: 'bash',
        args: ['-lc', input.command],
        cwd: input.cwd,
        env: input.env,
        signal,
      })
      const [stdout, stderr] = await Promise.all([result.stdout({ signal }), result.stderr({ signal })])
      return { exitCode: result.exitCode, stdout: truncateOutput(stdout), stderr: truncateOutput(stderr) }
    }),

  getPreviewUrl: (credentials, externalId, port) =>
    call(async () => {
      const sandbox = await get(credentials, externalId)
      return { url: sandbox.domain(port) }
    }),

  // Only for ports opened when the sandbox was made: `domain` throws for any other.
  getBrowserUrl: (credentials, externalId, port) =>
    call(async () => {
      const sandbox = await get(credentials, externalId)
      try {
        return { url: sandbox.domain(port) }
      } catch {
        return null
      }
    }),

  // Stops the session; the sandbox is persistent, so its filesystem is saved and the next call (`get` resumes) restores it.
  pause: (credentials, externalId) =>
    call(async () => {
      await (await get(credentials, externalId, false)).stop()
    }),

  // Keeps one alive while it's used (`get` resumes a stopped one).
  keepAwake: (credentials, externalId, timeoutMs) =>
    call(async () => {
      const sandbox = await get(credentials, externalId)
      const left = (sandbox.expiresAt?.getTime() ?? 0) - Date.now()
      // Only ever longer: Vercel can't shorten it, and stops at the plan's maximum.
      if (left < timeoutMs) await sandbox.extendTimeout(timeoutMs - Math.max(0, left))
    }),

  destroy: (credentials, externalId) =>
    call(async () => {
      try {
        const sandbox = await get(credentials, externalId, false)
        await sandbox.delete()
      } catch (error) {
        if (isNotFound(error)) return
        throw error
      }
    }),
}
