import { env } from '../config/env.js'
import type { Sandbox } from '../generated/prisma/client.js'
import { daemonToken } from '../lib/crypto.js'
import { callSandbox } from './daemon-service.js'
import { quote } from './repo-service.js'
import { markSetup, setupOf } from './sandbox-setup.js'

/*
 * Sets git in a sandbox up to log in to GitHub by itself: a credential helper
 * that asks core (sandbox-git.ts) for a short-lived token for the repo each
 * time git needs one. So a `git push` from the terminal or by the agent just
 * works, and no token is kept in the sandbox.
 */

const HELPER = '$HOME/.lunal/bin/git-credential-lunal'

/** Sandboxes already set up ("sandboxId"): once each, not on every message. */
const doneIn = new Set<string>()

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

/** Puts the helper in place and points git at it for github.com. Once per sandbox; quietly skipped where it can't be. */
export const ensureGitLogin = async (userId: string, sandbox: Sandbox) => {
  if (doneIn.has(sandbox.id) || setupOf(sandbox).git || !env.SANDBOX_API_URL) return
  const command = [
    'set -e',
    'mkdir -p "$HOME/.lunal/bin"',
    `printf %s "$LUNAL_HELPER" | base64 -d > "${HELPER}"`,
    `chmod 700 "${HELPER}"`,
    // Only for github.com, with the repo's path, so the token asked for is that repo's.
    'git config --global --replace-all credential.https://github.com.helper ""',
    `git config --global --add credential.https://github.com.helper "${HELPER}"`,
    'git config --global credential.https://github.com.useHttpPath true',
  ].join('\n')
  const result = await callSandbox(userId, sandbox.id, 'exec', {
    command,
    env: { LUNAL_HELPER: Buffer.from(helperScript(env.SANDBOX_API_URL, daemonToken(sandbox.id))).toString('base64') },
    timeoutMs: 20_000,
  }).catch(() => null)
  if (result?.exitCode === 0) {
    doneIn.add(sandbox.id)
    void markSetup(sandbox.id, { git: true })
  }
}
