/*
 * The daemon's own PATH is the bare one it was started with, but agents are
 * installed from a login shell (exec.ts), whose PATH has more: nvm's node,
 * a user npm prefix, ~/.local/bin. Installed there, `codex` (say) is found by
 * `command -v` and then not by the daemon starting it. So before an agent
 * starts, the daemon takes on a login shell's PATH: read again only after a
 * command has run since (an install may have added to it).
 */

const READ_TIMEOUT_MS = 10_000

let stale = true
let reading: Promise<void> | null = null

/** A command ran: the login shell's PATH may have changed. */
export const markPathStale = () => {
  stale = true
}

/** Login shell's entries first (as in the terminal), then any of the daemon's own it lacks. */
const merge = (login: string, own = '') => {
  const seen = new Set<string>()
  const entries: string[] = []
  for (const entry of [...login.split(':'), ...own.split(':')]) {
    if (!entry || seen.has(entry)) continue
    seen.add(entry)
    entries.push(entry)
  }
  return entries.join(':')
}

/** Brings the daemon's PATH up to a login shell's, if a command has run since it last did. */
export const withLoginPath = async () => {
  if (!stale) return
  reading ??= (async () => {
    stale = false
    const proc = Bun.spawn(['bash', '-lc', 'printf %s "$PATH"'], { env: process.env, stdin: 'ignore', stdout: 'pipe', stderr: 'ignore' })
    const timer = setTimeout(() => proc.kill('SIGKILL'), READ_TIMEOUT_MS)
    try {
      const path = (await new Response(proc.stdout).text()).trim()
      if ((await proc.exited) === 0 && path) process.env.PATH = merge(path, process.env.PATH)
    } finally {
      clearTimeout(timer)
    }
  })()
    .catch(() => {})
    .finally(() => {
      reading = null
    })
  await reading
}
