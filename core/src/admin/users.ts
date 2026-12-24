import { clerk } from '../lib/clerk.js'
import { HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { deletePrefix, r2Enabled } from '../lib/r2.js'
import { disconnectGitHub } from '../services/github-service.js'
import { deleteUserWithSlackCleanup } from '../services/slack-install-service.js'
import { ACTIVE_STATUSES, deleteProviderSnapshot, destroyOnProvider } from '../services/sandbox-service.js'

/**
 * What the admin dashboard can change on an account: its plan (the Self-host
 * license), role, sign-in (block), onboarding and GitHub link, or the whole
 * account, deleted with everything it has.
 */

const isStatus = (error: unknown, status: number) =>
  typeof error === 'object' && error !== null && 'status' in error && error.status === status

const warn = (what: string) => (error: unknown) => console.warn('[admin] couldn’t', what, error instanceof Error ? error.message : error)

const findUser = async (id: string) => {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, clerkId: true } })
  if (!user) throw new HttpError(404, 'not_found', 'User not found')
  return user
}

export interface UserChange {
  /** Give the Self-host license (as if bought), or take it away. Neither charges nor refunds in Polar. */
  license?: boolean
  role?: 'USER' | 'ADMIN'
  /** Block (ban in Clerk: signed out, can't sign in or use the API) or unblock. */
  blocked?: boolean
  /** Shows onboarding again, from where they left it. */
  resetOnboarding?: boolean
}

export const changeUser = async (id: string, change: UserChange) => {
  const user = await findUser(id)
  if (change.blocked !== undefined) {
    // Clerk owns sign-in; the local flag blocks the API at once, before its webhook arrives.
    await (change.blocked ? clerk.users.banUser(user.clerkId) : clerk.users.unbanUser(user.clerkId))
  }
  await prisma.user.update({
    where: { id },
    data: {
      ...(change.license !== undefined && { selfHostLicensedAt: change.license ? new Date() : null }),
      ...(change.role && { role: change.role }),
      ...(change.blocked !== undefined && { blocked: change.blocked }),
      ...(change.resetOnboarding && { onboardedAt: null, heardFrom: null }),
    },
  })
}

export const disconnectUserGitHub = async (id: string) => {
  await findUser(id)
  await disconnectGitHub(id)
}

/**
 * Deletes the account and everything it has: its sandboxes and environment
 * snapshots on the providers (with its own keys), its saved work, pictures
 * and student documents in R2, the GitHub grant, its Clerk sign-in, then every row (they cascade).
 * Cleanup on the providers is best effort: a key that no longer works leaves
 * that provider's things behind.
 */
export const deleteUserCompletely = async (id: string) => {
  const user = await findUser(id)
  // Nothing new starts while it's taken apart.
  await prisma.user.update({ where: { id }, data: { blocked: true } })

  const [sandboxes, snapshots] = await Promise.all([
    prisma.sandbox.findMany({ where: { userId: id, status: { in: [...ACTIVE_STATUSES] } } }),
    prisma.environmentSnapshot.findMany({
      where: { environment: { userId: id }, externalId: { not: null } },
      select: { credentialId: true, externalId: true },
    }),
  ])
  await Promise.all([
    ...sandboxes.map((sandbox) => destroyOnProvider(id, sandbox).catch(warn(`destroy sandbox ${sandbox.id}`))),
    ...snapshots.map((snapshot) =>
      deleteProviderSnapshot(id, snapshot.credentialId, snapshot.externalId!).catch(warn('delete an environment snapshot')),
    ),
  ])

  await disconnectGitHub(id).catch(warn('revoke GitHub'))
  if (r2Enabled) {
    await Promise.all([deletePrefix(`users/${id}/`), deletePrefix(`backgrounds/${id}/`), deletePrefix(`students/${id}/`)]).catch(
      warn('delete files in R2'),
    )
  }

  try {
    await clerk.users.deleteUser(user.clerkId)
  } catch (error) {
    if (!isStatus(error, 404)) throw error
  }
  await deleteUserWithSlackCleanup({ id })
  return { sandboxes: sandboxes.length, snapshots: snapshots.length }
}
