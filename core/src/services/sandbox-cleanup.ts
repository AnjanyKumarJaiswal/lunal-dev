import type { Sandbox, Task } from '../generated/prisma/client.js'
import { conflict, HttpError, notFoundError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { requireProvider } from './credential-service.js'
import { ACTIVE_STATUSES, destroyOnProvider, isSandboxBusy, pauseOnProvider, refreshSandbox, SETTING_LIMITS } from './sandbox-service.js'
import { pruneSnapshots, snapshotSandbox, snapshotsEnabled } from './snapshot-service.js'

/*
 * Sandboxes that pause when idle: notes the ones the provider has paused, so
 * their status doesn't stay RUNNING, and deletes them once they've gone unused
 * longer than their owner's `sandboxDeleteDays`. With R2 configured, a task's
 * work and agent sessions are saved first and come back with its next
 * message; a sandbox whose save fails is kept and tried again next sweep.
 */

const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS
const SWEEP_EVERY_MS = 60 * MINUTE_MS
const PAUSE_CHECK_EVERY_MS = MINUTE_MS

/** Asks the provider about sandboxes marked running that have sat idle past their owner's idle timeout. */
export const markPausedSandboxes = async () => {
  const candidates = await prisma.sandbox.findMany({
    where: {
      pauseWhenIdle: true,
      status: 'RUNNING',
      lastActiveAt: { lt: new Date(Date.now() - SETTING_LIMITS.sandboxIdleMinutes.min * MINUTE_MS) },
    },
    select: { id: true, userId: true, lastActiveAt: true, user: { select: { sandboxIdleMinutes: true } } },
    take: 200,
  })

  for (const sandbox of candidates) {
    if (sandbox.lastActiveAt.getTime() > Date.now() - sandbox.user.sandboxIdleMinutes * MINUTE_MS) continue
    if (isSandboxBusy(sandbox.id)) continue
    // Stores whatever the provider says: STOPPED, still RUNNING, or gone.
    await refreshSandbox(sandbox.userId, sandbox.id).catch((error: unknown) =>
      console.warn('[sandbox] state check failed for', sandbox.id, reason(error)),
    )
  }
}

const reason = (error: unknown) => (error instanceof HttpError ? error.message : error)

/**
 * Saves the task's work (where R2 is set up) and deletes the sandbox. Throws
 * when the save fails, keeping the sandbox. Not deleted when a run started
 * meanwhile.
 */
const saveAndDelete = async (sandbox: Sandbox, task: Task | null) => {
  const snapshotId = snapshotsEnabled && task && sandbox.repoPath ? await snapshotSandbox(sandbox.userId, task, sandbox) : null
  // Used while it saved (a file saved in the editor, a terminal): that would be lost, so it stays.
  if (isSandboxBusy(sandbox.id)) return { deleted: false, saved: false }

  // Claim it only if no run started meanwhile; record the save in the same step.
  const claimed = await prisma.$transaction(async (tx) => {
    const { count } = await tx.sandbox.updateMany({
      where: { id: sandbox.id, status: { in: [...ACTIVE_STATUSES] }, tasks: { none: { status: 'RUNNING' } } },
      data: { status: 'TERMINATED', terminatedAt: new Date() },
    })
    if (count && task && snapshotId) await tx.task.update({ where: { id: task.id }, data: { snapshotId } })
    return count > 0
  })
  if (!claimed) return { deleted: false, saved: false }

  // Already marked terminated: a failure here leaves a paused VM on the provider, nothing more.
  await destroyOnProvider(sandbox.userId, sandbox).catch((error: unknown) =>
    console.warn('[sandbox] provider delete failed for', sandbox.id, reason(error)),
  )
  if (task && snapshotId) await pruneSnapshots(sandbox.userId, task.id).catch(() => {})
  return { deleted: true, saved: snapshotId !== null }
}

/** Deletes the task's sandbox now, as if it had gone unused: its work is saved first and comes back with the next message. */
export const deleteTaskSandbox = async (userId: string, taskId: string) => {
  const found = await prisma.task.findFirst({ where: { id: taskId, userId }, include: { sandbox: true } })
  if (!found) throw notFoundError('Task not found.')
  const { sandbox, ...task } = found
  if (task.status === 'RUNNING') throw conflict('task_running', 'Wait for the task to finish first.')
  if (!sandbox || !(ACTIVE_STATUSES as readonly string[]).includes(sandbox.status)) {
    throw conflict('no_sandbox', 'This task has no sandbox to delete.')
  }
  if (isSandboxBusy(sandbox.id)) throw conflict('sandbox_busy', 'The sandbox is busy. Try again in a moment.')
  const result = await saveAndDelete(sandbox, task)
  if (!result.deleted) throw conflict('sandbox_busy', 'The sandbox was used while its work was saved. Try again.')
  return { saved: result.saved }
}

/**
 * Task sandboxes that don't pause on their own, idle past their owner's idle
 * time: paused by Lunal where the provider can (memory and all), or else
 * their work saved and the sandbox removed, as if it had gone unused; the
 * next message brings it back either way. Without R2 there's nothing to save
 * to, so those run until the provider's own timer ends them.
 */
export const retireIdleSandboxes = async () => {
  const candidates = await prisma.sandbox.findMany({
    where: {
      pauseWhenIdle: false,
      status: 'RUNNING',
      lastActiveAt: { lt: new Date(Date.now() - SETTING_LIMITS.sandboxIdleMinutes.min * MINUTE_MS) },
      tasks: { some: {}, none: { status: 'RUNNING' } },
    },
    include: { user: { select: { sandboxIdleMinutes: true } } },
    take: 100,
  })
  for (const { user, ...sandbox } of candidates) {
    if (sandbox.lastActiveAt.getTime() > Date.now() - user.sandboxIdleMinutes * MINUTE_MS) continue
    if (isSandboxBusy(sandbox.id)) continue
    const provider = requireProvider(sandbox.provider)
    try {
      if (provider.pause) {
        await pauseOnProvider(sandbox.userId, sandbox)
        continue
      }
      if (!snapshotsEnabled || !sandbox.repoPath) continue
      const task = await prisma.task.findFirst({ where: { sandboxId: sandbox.id } })
      await saveAndDelete(sandbox, task)
    } catch (error) {
      console.warn('[sandbox] idle pause failed, keeping', sandbox.id, reason(error))
      // Trying woke it; that isn't use, so the next pass tries again.
      await prisma.sandbox.update({ where: { id: sandbox.id }, data: { lastActiveAt: sandbox.lastActiveAt } }).catch(() => {})
    }
  }
}

export const deleteStaleSandboxes = async () => {
  const candidates = await prisma.sandbox.findMany({
    where: {
      // Ones that pause on their own, and ones Lunal paused.
      OR: [{ pauseWhenIdle: true }, { status: 'STOPPED' }],
      status: { in: [...ACTIVE_STATUSES] },
      lastActiveAt: { lt: new Date(Date.now() - SETTING_LIMITS.sandboxDeleteDays.min * DAY_MS) },
      tasks: { none: { status: 'RUNNING' } },
    },
    include: { user: { select: { sandboxDeleteDays: true } } },
    take: 200,
  })

  let deleted = 0
  for (const { user, ...sandbox } of candidates) {
    if (sandbox.lastActiveAt.getTime() > Date.now() - user.sandboxDeleteDays * DAY_MS) continue
    if (isSandboxBusy(sandbox.id)) continue
    const task = await prisma.task.findFirst({ where: { sandboxId: sandbox.id } })
    try {
      if ((await saveAndDelete(sandbox, task)).deleted) deleted++
    } catch (error) {
      console.warn('[sandbox] save failed, keeping', sandbox.id, reason(error))
      // Saving woke it; that isn't use, so the next sweep tries again.
      await prisma.sandbox.update({ where: { id: sandbox.id }, data: { lastActiveAt: sandbox.lastActiveAt } })
    }
  }
  if (deleted) console.log(`[sandbox] deleted ${deleted} unused sandbox(es)`)
}

/** Runs `job` now and then every `everyMs`, never two at once. */
const every = (name: string, everyMs: number, job: () => Promise<void>) => {
  let running = false
  const run = async () => {
    if (running) return
    running = true
    try {
      await job()
    } catch (error) {
      console.error(`[sandbox] ${name} failed`, error)
    } finally {
      running = false
    }
  }
  void run()
  return setInterval(() => void run(), everyMs).unref()
}

/** Checks for paused sandboxes every minute and deletes unused ones hourly. */
export const startSandboxSweeper = () => {
  every('pause check', PAUSE_CHECK_EVERY_MS, markPausedSandboxes)
  every('idle pass', PAUSE_CHECK_EVERY_MS, retireIdleSandboxes)
  every('sweep', SWEEP_EVERY_MS, deleteStaleSandboxes)
}
