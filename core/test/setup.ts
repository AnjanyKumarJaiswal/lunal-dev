import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/*
 * Core validates its environment when src/config/env.ts is imported. Tests
 * run with these stand-ins only: every variable that file reads is cleared
 * first, so a value in the shell or in core/.env (say a short ADMIN_API_KEY)
 * can't change or break a test. Nothing here talks to a database.
 */
const source = readFileSync(new URL('../src/config/env.ts', import.meta.url), 'utf8')
for (const [, name] of source.matchAll(/^\s+([A-Z][A-Z0-9_]+):/gm)) delete process.env[name!]
// And dotenv's own settings (DOTENV_OVERRIDE, ...), so none can load another file over these.
for (const name of Object.keys(process.env)) if (name.startsWith('DOTENV_')) delete process.env[name]

// Keep `import 'dotenv/config'` from loading core/.env (or any file a shell
// variable points it at). Newer dotenv reads DOTENV_PATH first.
const noEnvFile = fileURLToPath(new URL('./no-such.env', import.meta.url))
process.env.DOTENV_PATH = noEnvFile
process.env.DOTENV_CONFIG_PATH = noEnvFile

Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  CREDENTIALS_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
  WEB_ORIGINS: 'http://localhost:3000,https://*.preview.example.com',
})
