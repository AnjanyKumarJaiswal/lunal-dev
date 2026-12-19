import { env } from '../config/env.js'
import type { Sandbox } from '../generated/prisma/client.js'
import { GIT_TOKEN_TTL_MS, gitHelperToken } from '../lib/crypto.js'
import { prisma } from '../lib/prisma.js'
import { callSandbox } from './daemon-service.js'
import { quote } from './repo-service.js'
import { markSetup, setupOf } from './sandbox-setup.js'

/*
 * Sets git in a sandbox up to log in to GitHub by itself: a credential helper
 * that asks core (sandbox-git.ts) for a short-lived token for the repo each
 * time git needs one. So a `git push` from the terminal or by the agent just
 * works, and no GitHub token is kept in the sandbox.
 *
 * The helper holds its own git token (lib/crypto.ts gitHelperToken), never the
 * daemon's: anything in the sandbox can read the file, and that token is good
 * only for the credential endpoint, for this sandbox, for GIT_TOKEN_TTL_MS, and
 * until the sandbox's token version moves on. So it's rewritten with a fresh
 * one on agent runs and terminal opens once it's past half its life or its
 * version is stale.
 */

const HELPER = '$HOME/.lunal/bin/git-credential-lunal'

/** Rewritten once less than this is left of its token. */
const REFRESH_WITHIN_MS = GIT_TOKEN_TTL_MS / 2

/** What the sandbox's helper holds, kept on its row: `<token version>.<expires (ms)>`. */
const SETUP_KEY = 'gitLogin'

const parseSetup = (value: unknown) => {
  const [version, expiresAt] = typeof value === 'string' ? value.split('.').map(Number) : []
  return Number.isInteger(version) && Number.isFinite(expiresAt) ? { version: version!, expiresAt: expiresAt! } : null
}

/** Setups in flight, by sandbox: concurrent callers share one. */
const inflight = new Map<string, Promise<void>>()

/** The helper: git runs it with "get" and the host and path on stdin; it prints the login, or nothing. */
export const helperScript = (url: string, token: string) =>
  [
    '#!/bin/sh',
    '# Lunal: logs git in to GitHub with a short-lived token for this repo.',
    '[ "$1" = get ] || exit 0',
    'input=$(cat)',
    'host=$(printf "%s\\n" "$input" | sed -n "s/^host=//p")',
    'path=$(printf "%s\\n" "$input" | sed -n "s/^path=//p")',
    '[ "$host" = github.com ] && [ -n "$path" ] || exit 0',
    `url=${quote(`${url.replace(/\/$/, '')}/sandbox-git/credential`)}`,
    `auth=${quote(`Authorization: Bearer ${token}`)}`,
    'if command -v curl >/dev/null 2>&1; then',
    '  curl -fsS --max-time 20 -G -H "$auth" --data-urlencode "path=$path" "$url" 2>/dev/null',
    'else',
    '  enc=$(printf "%s" "$path" | sed "s/[^A-Za-z0-9._~/-]/%&/g")',
    '  wget -qO- --timeout=20 --header="$auth" "$url?path=$enc" 2>/dev/null',
    'fi',
    'exit 0',
  ].join('\n')

/**
 * Puts the helper in place with a fresh token and points git at it for
 * github.com, unless the one there is current and has long enough left.
 * Quietly skipped where it can't be.
 */
export const ensureGitLogin = (userId: string, sandbox: Pick<Sandbox, 'id'>) => {
  if (!env.SANDBOX_API_URL) return Promise.resolve()
  const running = inflight.get(sandbox.id)
  if (running) return running
  const job = setUp(userId, sandbox.id, env.SANDBOX_API_URL).finally(() => inflight.delete(sandbox.id))
  inflight.set(sandbox.id, job)
  return job
}

const setUp = async (userId: string, sandboxId: string, apiUrl: string) => {
  // Read now, not from the caller's row: a daemon restart just before may have moved the version on.
  const row = await prisma.sandbox.findUnique({ where: { id: sandboxId }, select: { tokenVersion: true, setup: true } })
  if (!row) return
  const there = parseSetup(setupOf(row)[SETUP_KEY])
  if (there && there.version === row.tokenVersion && there.expiresAt - Date.now() > REFRESH_WITHIN_MS) return

  const { token, expiresAt } = gitHelperToken(sandboxId, row.tokenVersion)
  const command = [
    'set -e',
    'mkdir -p "$HOME/.lunal/bin"',
    // Written aside and moved into place, so git never runs a half-written helper.
    `printf %s "$LUNAL_HELPER" | base64 -d > "${HELPER}.tmp"`,
    `chmod 700 "${HELPER}.tmp"`,
    `mv -f "${HELPER}.tmp" "${HELPER}"`,
    // Only for github.com, with the repo's path, so the token asked for is that repo's.
    'git config --global --replace-all credential.https://github.com.helper ""',
    `git config --global --add credential.https://github.com.helper "${HELPER}"`,
    'git config --global credential.https://github.com.useHttpPath true',
  ].join('\n')
  const result = await callSandbox(userId, sandboxId, 'exec', {
    command,
    env: { LUNAL_HELPER: Buffer.from(helperScript(apiUrl, token)).toString('base64') },
    timeoutMs: 20_000,
  }).catch(() => null)
  if (result?.exitCode === 0) await markSetup(sandboxId, { [SETUP_KEY]: `${row.tokenVersion}.${expiresAt}` })
}
