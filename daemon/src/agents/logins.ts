import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type { AgentLogin } from '@lunal/shared'
import * as p from '../params.ts'

/*
 * Subscription logins (Codex's auth.json, say). The agent refreshes its file
 * as it runs, and a refresh cancels the copy core has: so each change goes
 * back to core, and a file the agent changed is never overwritten with the
 * older one core sends next.
 */

/** A leading ~/ is this user's home. */
export const expandHome = (path: string) => (path.startsWith('~/') ? join(homedir(), path.slice(2)) : path)

/** What each login file held when last written or sent back: anything else there is the agent's refresh. */
const known = new Map<string, string>()

const read = (path: string) => readFile(path, 'utf8').catch(() => null)

export const parseLogin = (params: Record<string, unknown>): AgentLogin | undefined => {
  if (params.login === undefined) return undefined
  const login = p.object(params.login)
  const files = Array.isArray(login.files)
    ? login.files.slice(0, 8).map((file) => {
        const entry = p.object(file)
        return { path: p.string(entry, 'path', 500), content: p.string(entry, 'content', 32_768) }
      })
    : undefined
  return {
    id: p.string(login, 'id', 100),
    path: p.string(login, 'path', 500),
    content: p.string(login, 'content', 32_768),
    ...(files ? { files } : {}),
  }
}

/**
 * Puts core's login where the agent reads it. 'kept' when the agent had
 * refreshed the one there (newer, so it stays and goes back to core),
 * 'written' when this is a new login for the agent to pick up.
 */
export const placeLogin = async (login: AgentLogin, report: (content: string) => void): Promise<'same' | 'written' | 'kept'> => {
  // The files beside it don't change as the agent runs: written as given.
  for (const file of login.files ?? []) {
    const at = expandHome(file.path)
    if ((await read(at)) === file.content) continue
    await mkdir(dirname(at), { recursive: true, mode: 0o700 })
    await writeFile(at, file.content, { mode: 0o600 })
  }
  const path = expandHome(login.path)
  const there = await read(path)
  const last = known.get(path)
  if (there !== null && last !== undefined && there !== last) {
    known.set(path, there)
    report(there)
    return 'kept'
  }
  known.set(path, login.content)
  if (there === login.content) return 'same'
  await mkdir(dirname(path), { recursive: true, mode: 0o700 })
  await writeFile(path, login.content, { mode: 0o600 })
  return 'written'
}

/** Sends the login back if the agent changed it since. */
export const checkLogin = async (login: AgentLogin, report: (content: string) => void) => {
  const path = expandHome(login.path)
  const there = await read(path)
  if (there === null || there === known.get(path)) return
  known.set(path, there)
  report(there)
}
