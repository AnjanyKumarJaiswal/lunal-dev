import { Router } from 'express'
import { verifyDaemonToken } from '../lib/crypto.js'
import { prisma } from '../lib/prisma.js'
import { getRepoAccess } from '../services/github-service.js'
import { sandboxRepos } from '../services/repo-service.js'

/*
 * GitHub logins for git inside a sandbox: its credential helper
 * (git-credential-lunal, set up by git-login.ts) asks here whenever git
 * talks to github.com, with the sandbox's own token. The answer is a
 * short-lived token for that one repo, and only for the repos cloned in that
 * sandbox, so `git push` and `git pull` work from its terminal and its agent
 * with nothing stored there.
 */

export const sandboxGitRouter = Router()

/** ?path=owner/name.git (as git gives it) → git's credential format: username and password lines. */
sandboxGitRouter.get('/credential', async (req, res) => {
  const header = req.get('authorization') ?? ''
  const sandboxId = header.startsWith('Bearer ') ? verifyDaemonToken(header.slice(7).trim()) : null
  if (!sandboxId) return void res.status(401).type('text/plain').send('')

  const sandbox = await prisma.sandbox.findUnique({ where: { id: sandboxId } })
  if (!sandbox || sandbox.status === 'TERMINATED' || sandbox.status === 'ERROR') return void res.status(404).type('text/plain').send('')

  const path = String(req.query.path ?? '')
    .replace(/^\/+/, '')
    .replace(/\.git\/?$/, '')
  const repo = sandboxRepos(sandbox).find((r) => r.fullName.toLowerCase() === path.toLowerCase())
  // Only the sandbox's own repos.
  if (!repo) return void res.status(404).type('text/plain').send('')

  try {
    // Push access where the user has it; else reading still works.
    const access = await getRepoAccess(sandbox.userId, repo.fullName, 'push').catch(() => getRepoAccess(sandbox.userId, repo.fullName, 'pull'))
    res.set('Cache-Control', 'no-store').type('text/plain').send(`username=x-access-token\npassword=${access.token}\n`)
  } catch {
    res.status(403).type('text/plain').send('')
  }
})
