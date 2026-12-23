#!/usr/bin/env node
/*
 * Checks a local setup and says what's missing: `pnpm dev:doctor`.
 * Changes nothing. Exits 1 if anything needed to run the app is missing.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { connect } from 'node:net'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bold, fail, ok, output, step, warn } from './lib/ui.mjs'
import { atLeast } from './lib/versions.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let problems = 0
const problem = (text) => {
  problems++
  fail(text)
}

/** Whether something accepts TCP connections on host:port. */
const listening = (host, port) =>
  new Promise((resolve) => {
    const socket = connect({ host, port, timeout: 1500 })
    const done = (result) => {
      socket.destroy()
      resolve(result)
    }
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })

step('Tools')
if (!atLeast(process.version, '22.12.0')) problem(`Node ${process.version} is too old: install Node 24 LTS`)
else if (!atLeast(process.version, '24.0.0')) warn(`Node ${process.version}: some dependencies need Node 24`)
else ok(`Node ${process.version}`)
const wanted = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).packageManager?.replace(/^pnpm@/, '')
const pnpm = output('pnpm', ['--version'])
if (!pnpm) problem('pnpm is not installed: run `corepack enable`')
else if (wanted && pnpm !== wanted) warn(`pnpm ${pnpm}; this repo uses ${wanted} (run \`corepack enable\`)`)
else ok(`pnpm ${pnpm}`)
const bun = output('bun', ['--version'])
if (bun) ok(`Bun ${bun}`)
else warn('Bun is not installed (needed only to run the daemon locally)')

step('Dependencies')
if (!existsSync(join(root, 'node_modules'))) problem('Dependencies are not installed: run `pnpm install`')
else ok('Dependencies installed')
if (!existsSync(join(root, 'shared', 'dist', 'index.js'))) problem('@lunal/shared is not built: run `pnpm --filter @lunal/shared build`')
else ok('@lunal/shared built')
if (!existsSync(join(root, 'core', 'src', 'generated', 'prisma')))
  problem('Prisma client not generated: run `pnpm --filter core db:generate`')
else ok('Prisma client generated')

step('Environment')
// Reads .env files with dotenv, which only exists once dependencies are installed.
const envFile = await import('./lib/env-file.mjs').catch(() => null)
if (!envFile) {
  problem('Can’t check the .env files until dependencies are installed: run `pnpm install`')
  console.log(bold(`\n${problems} problem${problems === 1 ? '' : 's'} to fix.`))
  process.exit(1)
}
const { getEnv, isPlaceholder, isPublishableKey, isSecretKey } = envFile
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null)
const coreEnv = read(join(root, 'core', '.env'))
const webEnv = read(join(root, 'web', '.env'))
if (coreEnv === null) problem('core/.env is missing: run `pnpm dev:setup`')
if (webEnv === null) problem('web/.env is missing: run `pnpm dev:setup`')

if (coreEnv !== null) {
  const key = getEnv(coreEnv, 'CREDENTIALS_ENCRYPTION_KEY')
  if (isPlaceholder(key)) problem('CREDENTIALS_ENCRYPTION_KEY is not set in core/.env: run `pnpm dev:setup`')
  else if (Buffer.from(key, 'base64').length !== 32) problem('CREDENTIALS_ENCRYPTION_KEY must be 32 bytes in base64')
  else ok('CREDENTIALS_ENCRYPTION_KEY')

  const secret = getEnv(coreEnv, 'CLERK_SECRET_KEY')
  const publishable = getEnv(coreEnv, 'CLERK_PUBLISHABLE_KEY')
  if (isPlaceholder(secret) || isPlaceholder(publishable)) {
    warn('Clerk keys are not set in core/.env: the app runs, but sign-in won’t work')
  } else if (!isSecretKey(secret)) problem('CLERK_SECRET_KEY in core/.env is not a secret key (sk_test_… or sk_live_…)')
  else if (!isPublishableKey(publishable)) problem('CLERK_PUBLISHABLE_KEY in core/.env is not a publishable key (pk_test_… or pk_live_…)')
  else ok('Clerk keys in core/.env')
  if (webEnv !== null) {
    const webKey = getEnv(webEnv, 'VITE_CLERK_PUBLISHABLE_KEY')
    if (isPlaceholder(webKey)) warn('VITE_CLERK_PUBLISHABLE_KEY is not set in web/.env')
    else if (!isPublishableKey(webKey)) {
      problem(
        'VITE_CLERK_PUBLISHABLE_KEY in web/.env is not a publishable key. It goes to the browser: if it’s a secret key, replace it and rotate it in Clerk',
      )
    } else if (!isPlaceholder(publishable) && webKey !== publishable) {
      problem('VITE_CLERK_PUBLISHABLE_KEY (web/.env) and CLERK_PUBLISHABLE_KEY (core/.env) are different keys')
    } else ok('Clerk key in web/.env')
  }

  const api = getEnv(coreEnv, 'SANDBOX_API_URL')
  if (!api) warn('SANDBOX_API_URL is not set: sandboxes can’t reach core, so tasks won’t run (see CONTRIBUTING.md)')
  // Set, not shown: anyone with the tunnel's address can reach your local core.
  else ok('SANDBOX_API_URL is set')

  step('Database')
  const databaseUrl = getEnv(coreEnv, 'DATABASE_URL')
  if (process.env.DATABASE_URL && process.env.DATABASE_URL !== databaseUrl) {
    warn('DATABASE_URL is exported in your shell and differs from core/.env: core uses the shell’s. Unset it unless you mean that')
  }
  let url = null
  try {
    url = databaseUrl ? new URL(databaseUrl) : null
  } catch {}
  if (!url) problem('DATABASE_URL is missing or not a URL in core/.env')
  else if (!(await listening(url.hostname, Number(url.port || 5432)))) {
    problem(`Nothing is listening at ${url.host}: run \`pnpm db:start\` (then \`pnpm dev:setup\` if its address changed)`)
  } else {
    ok(`Database reachable at ${url.host}`)
    // core/.env's URLs explicitly, so a DATABASE_URL in the shell can't point this elsewhere.
    const status = spawnSync('pnpm', ['--filter', 'core', 'exec', 'prisma', 'migrate', 'status'], {
      cwd: root,
      encoding: 'utf8',
      // dotenv's own variables (DOTENV_PATH, DOTENV_OVERRIDE, ...) dropped, so no other file can win.
      env: {
        ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('DOTENV_'))),
        DATABASE_URL: databaseUrl,
        SHADOW_DATABASE_URL: getEnv(coreEnv, 'SHADOW_DATABASE_URL') ?? '',
      },
      shell: process.platform === 'win32',
    })
    if (status.status === 0) ok('Migrations up to date')
    else problem('Migrations are not up to date: run `pnpm db:deploy`')
  }
}

step('Ports')
for (const [port, what] of [
  [3000, 'web'],
  [4000, 'core'],
]) {
  if (await listening('127.0.0.1', port))
    warn(`Port ${port} (${what}) is in use: fine if it's your dev server, otherwise stop what's using it`)
  else ok(`Port ${port} (${what}) is free`)
}

console.log()
if (problems) {
  console.log(bold(`${problems} problem${problems === 1 ? '' : 's'} to fix.`))
  process.exit(1)
}
console.log(bold('Ready. Run `pnpm dev`.'))
