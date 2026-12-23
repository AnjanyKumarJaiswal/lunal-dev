#!/usr/bin/env node
/*
 * Gets a fresh clone ready to run: `pnpm dev:setup`.
 *
 *   1. checks Node, pnpm, Bun and git,
 *   2. installs dependencies,
 *   3. creates core/.env and web/.env from their examples, with a new
 *      encryption key (it never asks for your Clerk keys: you add those to
 *      the files yourself, and it says which),
 *   4. starts the local database and points DATABASE_URL at it,
 *   5. applies the migrations.
 *
 * Safe to run again: it never overwrites a value you've set, only fills in
 * what's missing. Flags:
 *   --skip-install  don't run pnpm install
 *   --skip-db       don't start the database or migrate
 */
import { randomBytes } from 'node:crypto'
import { chmodSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SERVER_NAME, serverUrls } from './lib/prisma-dev.mjs'
import { bold, dim, fail, ok, output, run, runHidden, step, warn } from './lib/ui.mjs'
import { atLeast } from './lib/versions.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const flags = new Set(process.argv.slice(2))
const core = join(root, 'core')

const NODE_MIN = '22.12.0'
const NODE_RECOMMENDED = '24.0.0'

// 1. Tools
step('1. Tools')
if (!atLeast(process.version, NODE_MIN)) {
  fail(`Node ${process.version} is too old. Install Node 24 LTS (https://nodejs.org) and run this again.`)
  process.exit(1)
}
if (atLeast(process.version, NODE_RECOMMENDED)) ok(`Node ${process.version}`)
else warn(`Node ${process.version}: some dependencies need Node 24. Install Node 24 LTS if anything fails.`)

const wanted = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).packageManager?.replace(/^pnpm@/, '')
const pnpm = output('pnpm', ['--version'])
if (!pnpm) {
  fail('pnpm is not installed. Run `corepack enable` (or `npm install -g corepack` first), then run this again.')
  process.exit(1)
}
if (wanted && pnpm !== wanted) warn(`pnpm ${pnpm}; this repo uses ${wanted}. Run \`corepack enable\` to use it automatically.`)
else ok(`pnpm ${pnpm}`)

const bun = output('bun', ['--version'])
if (bun) ok(`Bun ${bun}`)
else warn('Bun is not installed. You only need it to run the daemon locally: https://bun.sh')
if (!output('git', ['--version'])) warn('git is not installed.')

// 2. Dependencies
step('2. Dependencies')
if (flags.has('--skip-install')) console.log(dim('Skipped (--skip-install).'))
else if (!run('pnpm', ['install'], { cwd: root })) {
  fail('pnpm install failed. Fix the error above and run this again.')
  process.exit(1)
} else ok('Installed (and built @lunal/shared, generated the Prisma client)')

// Reads .env files with dotenv, which only exists once dependencies are installed.
let envFile
try {
  envFile = await import('./lib/env-file.mjs')
} catch {
  fail('Dependencies are missing. Run `pnpm install` (or this script without --skip-install).')
  process.exit(1)
}
const { getEnv, isPlaceholder, isPublishableKey, isSecretKey, redact, setEnv } = envFile

// 3. Environment files
step('3. Environment files')
const files = { core: join(core, '.env'), web: join(root, 'web', '.env') }
for (const [name, file] of Object.entries(files)) {
  if (existsSync(file)) ok(`${name}/.env exists; only missing values are filled in`)
  else {
    copyFileSync(`${file}.example`, file)
    // It's about to hold secrets: readable by you only.
    if (process.platform !== 'win32') chmodSync(file, 0o600)
    ok(`Created ${name}/.env from ${name}/.env.example`)
  }
}
let coreEnv = readFileSync(files.core, 'utf8')
let webEnv = readFileSync(files.web, 'utf8')

/** Applies an edit, or stops with what to fix when the file can't be edited safely. */
const edit = (text, file, name, value) => {
  try {
    return setEnv(text, name, value)
  } catch (error) {
    fail(`${file}: ${error.message}`)
    process.exit(1)
  }
}

if (isPlaceholder(getEnv(coreEnv, 'CREDENTIALS_ENCRYPTION_KEY'))) {
  coreEnv = edit(coreEnv, 'core/.env', 'CREDENTIALS_ENCRYPTION_KEY', randomBytes(32).toString('base64'))
  ok('Generated CREDENTIALS_ENCRYPTION_KEY')
} else ok('CREDENTIALS_ENCRYPTION_KEY is set')

// Clerk: setup never asks for keys, so a secret is never typed into this
// terminal. You put them in the files yourself. The one thing filled in is the
// publishable key (safe in a browser) when it's set in one file and empty in
// the other. A secret key is never copied into web/.env: anything VITE_ ends
// up in the browser.
const corePublishable = getEnv(coreEnv, 'CLERK_PUBLISHABLE_KEY')
const webKey = getEnv(webEnv, 'VITE_CLERK_PUBLISHABLE_KEY')
if (isPublishableKey(corePublishable) && isPlaceholder(webKey)) {
  webEnv = edit(webEnv, 'web/.env', 'VITE_CLERK_PUBLISHABLE_KEY', corePublishable)
  ok('Copied the Clerk publishable key from core/.env to web/.env')
} else if (isPublishableKey(webKey) && isPlaceholder(corePublishable)) {
  coreEnv = edit(coreEnv, 'core/.env', 'CLERK_PUBLISHABLE_KEY', webKey)
  ok('Copied the Clerk publishable key from web/.env to core/.env')
}

const finalSecret = getEnv(coreEnv, 'CLERK_SECRET_KEY')
const finalPublishable = getEnv(coreEnv, 'CLERK_PUBLISHABLE_KEY')
const finalWeb = getEnv(webEnv, 'VITE_CLERK_PUBLISHABLE_KEY')
let clerkReady = true
if (!isPlaceholder(finalSecret) && !isSecretKey(finalSecret)) {
  warn('CLERK_SECRET_KEY in core/.env doesn’t look like a secret key (sk_test_… or sk_live_…). Left as it is.')
  clerkReady = false
}
if (!isPlaceholder(finalPublishable) && !isPublishableKey(finalPublishable)) {
  warn('CLERK_PUBLISHABLE_KEY in core/.env doesn’t look like a publishable key (pk_test_… or pk_live_…). Left as it is.')
  clerkReady = false
}
if (!isPlaceholder(finalWeb) && !isPublishableKey(finalWeb)) {
  warn(
    'VITE_CLERK_PUBLISHABLE_KEY in web/.env isn’t a publishable key. Anything in it is sent to the browser: if it’s a secret key, replace it and rotate that key in Clerk.',
  )
  clerkReady = false
}
if (isPublishableKey(finalPublishable) && isPublishableKey(finalWeb) && finalPublishable !== finalWeb) {
  warn('The publishable keys in core/.env and web/.env are different. Left as they are: make them the same key.')
  clerkReady = false
}
if (isPlaceholder(finalSecret) || isPlaceholder(finalPublishable) || isPlaceholder(finalWeb)) clerkReady = false
if (clerkReady) ok('Clerk keys are set')
else if (isPlaceholder(finalSecret) || isPlaceholder(finalPublishable) || isPlaceholder(finalWeb)) {
  warn('Clerk keys are not set yet: the app runs, but you can’t sign in. See "Still to do" at the end.')
}

writeFileSync(files.core, coreEnv)
writeFileSync(files.web, webEnv)

// 4. Database
step('4. Database')
let databaseReady = false
// The database URLs as core/.env has them, passed explicitly to every Prisma
// command: a DATABASE_URL exported in your shell would otherwise win over the
// file (dotenv never overrides) and point these commands at another database.
// dotenv's own variables (DOTENV_PATH, DOTENV_OVERRIDE, ...) are dropped too,
// so nothing in the shell can make Prisma load another file over these.
const withoutDotenv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('DOTENV_')))
const databaseEnv = () => ({
  ...withoutDotenv(),
  // prisma.config.ts needs some DATABASE_URL to load, even just to start the server.
  DATABASE_URL: getEnv(coreEnv, 'DATABASE_URL') || 'postgres://postgres:postgres@localhost:5432/placeholder',
  SHADOW_DATABASE_URL: getEnv(coreEnv, 'SHADOW_DATABASE_URL') ?? '',
})
if (process.env.DATABASE_URL && process.env.DATABASE_URL !== getEnv(coreEnv, 'DATABASE_URL')) {
  warn(
    'DATABASE_URL is exported in your shell. This setup uses core/.env’s; `pnpm dev` would use the shell’s. Unset it to avoid surprises.',
  )
}
const brokenServer = () => {
  fail(`The local database "${SERVER_NAME}" was created with the same port for both of its databases (an older db:start did this).`)
  console.log(
    `  To recreate it, ${bold('this deletes its data')}: pnpm db:stop && pnpm --filter core exec prisma dev rm ${SERVER_NAME}, then run this again.`,
  )
}
if (flags.has('--skip-db')) console.log(dim('Skipped (--skip-db).'))
else if (serverUrls(SERVER_NAME)?.broken) brokenServer()
else if (!runHidden('pnpm', ['db:start'], { cwd: root, env: databaseEnv() })) {
  if (serverUrls(SERVER_NAME)?.broken) brokenServer()
  else fail('Couldn’t start the local database. Run `pnpm db:start` to see why.')
} else {
  const urls = serverUrls(SERVER_NAME)
  if (!urls) {
    warn(
      `Started, but couldn’t read its address. Run \`cd core && PORT= pnpm exec prisma dev --name ${SERVER_NAME}\` to see it, and set DATABASE_URL and SHADOW_DATABASE_URL in core/.env.`,
    )
  } else if (urls.broken) brokenServer()
  else {
    for (const [key, value] of [
      ['DATABASE_URL', urls.database],
      ['SHADOW_DATABASE_URL', urls.shadow],
    ]) {
      if (getEnv(coreEnv, key) === value) continue
      coreEnv = edit(coreEnv, 'core/.env', key, value)
      ok(`${key} → ${redact(value)}`)
    }
    writeFileSync(files.core, coreEnv)
    ok(`Local database "${SERVER_NAME}" is running`)

    // 5. Migrations, only once core/.env is known to point at this database.
    step('5. Migrations')
    const saved = readFileSync(files.core, 'utf8')
    if (getEnv(saved, 'DATABASE_URL') !== urls.database || getEnv(saved, 'SHADOW_DATABASE_URL') !== urls.shadow) {
      fail(
        'core/.env doesn’t point at the local database after editing it. Check DATABASE_URL and SHADOW_DATABASE_URL there; nothing was migrated.',
      )
    } else databaseReady = runHidden('pnpm', ['db:deploy'], { cwd: root, env: databaseEnv() })
    if (databaseReady) ok(`Migrations applied to ${redact(urls.database)}`)
    else fail('Migrations failed. Fix the error above and run `pnpm db:deploy`.')
  }
}

// Done
step('Next')
console.log(`  ${bold('pnpm dev')}          web on http://localhost:3000, core on http://localhost:4000`)
console.log(`  ${bold('pnpm dev:doctor')}   checks this setup and says what's missing`)
console.log(`  ${bold('pnpm check')}        typecheck, lint and tests, before you open a pull request`)
if (!clerkReady) {
  console.log(`\n${bold('Still to do: add your Clerk keys')} ${dim('(dashboard.clerk.com → your app → API keys)')}`)
  if (isPlaceholder(finalSecret)) console.log(`  core/.env   CLERK_SECRET_KEY=sk_test_…`)
  if (isPlaceholder(finalPublishable)) console.log(`  core/.env   CLERK_PUBLISHABLE_KEY=pk_test_…`)
  if (isPlaceholder(finalWeb)) console.log(`  web/.env    VITE_CLERK_PUBLISHABLE_KEY=pk_test_…  ${dim('(the same publishable key)')}`)
  console.log(dim('  Then run `pnpm dev:doctor` to check them.'))
}
console.log(dim('To run tasks in sandboxes, see "Running tasks end to end" in CONTRIBUTING.md.'))
process.exit(databaseReady || flags.has('--skip-db') ? 0 : 1)
