import { conflict, notFoundError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { devtoolsToken } from '../lib/crypto.js'
import { DEVTOOLS_UI_VERSION } from './devtools-service.js'
import { previewOrigin } from './preview-gateway.js'

/*
 * Previews of servers running in a task's sandbox, served by our gateway
 * (preview-gateway.ts) on their own origin, through the sandbox's daemon.
 */

export interface Preview {
  url: string
  /** For the browser view's DevTools panel: pages and panel meet under the token. */
  devtools: { token: string; uiVersion: string }
}

/** The preview link for `port` in the task's sandbox. */
export const openPreview = async (userId: string, taskId: string, port: number): Promise<Preview> => {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId }, include: { sandbox: true } })
  if (!task) throw notFoundError('Task not found.')
  const sandbox = task.sandbox
  if (!sandbox || sandbox.status === 'TERMINATED' || sandbox.status === 'ERROR') {
    throw conflict('sandbox_not_running', 'This task has no running sandbox.')
  }
  return { url: previewOrigin(sandbox.id, port), devtools: { token: devtoolsToken(sandbox.id), uiVersion: DEVTOOLS_UI_VERSION } }
}
