/*
 * Runs the daemon by hand against this server, for one sandbox, while
 * developing:
 *
 *   pnpm --filter core daemon:run <sandboxId> [coreUrl]
 *
 * coreUrl defaults to http://localhost:<PORT>. The sandbox's daemon token is
 * worked out here and handed to the daemon in its environment only: it's
 * never printed, so it can't end up in the terminal, its scrollback or your
 * shell history. The daemon removes it from its own environment once read
 * (daemon/src/config.ts), so the agents and shells it starts don't get it.
 */
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// The shell's environment, taken before core loads core/.env into this
// process: the daemon gets this, never core's own secrets (Clerk, the
// encryption key, ...), which agents and shells it starts would inherit.
const shellEnv = { ...process.env }

const [sandboxId, url] = process.argv.slice(2)
if (!sandboxId) {
  console.error('Usage: pnpm --filter core daemon:run <sandboxId> [coreUrl]')
  process.exit(1)
}

const { env } = await import('../config/env.js')
const { daemonToken } = await import('../lib/crypto.js')

const root = fileURLToPath(new URL('../../../', import.meta.url))
const child = spawn('pnpm', ['--filter', 'daemon', 'dev'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...shellEnv, LUNAL_URL: url ?? `http://localhost:${env.PORT}`, LUNAL_TOKEN: daemonToken(sandboxId) },
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal))
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)))
