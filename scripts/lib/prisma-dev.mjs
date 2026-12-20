import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** The local database server `pnpm db:start` runs (core/package.json). */
export const SERVER_NAME = 'cloud'

/** Where `prisma dev` keeps its servers' state, per platform. */
export const stateDir = (env = process.env, platform = process.platform, home = homedir()) => {
  if (platform === 'darwin') return join(home, 'Library', 'Application Support', 'prisma-dev-nodejs')
  if (platform === 'win32') return join(env.LOCALAPPDATA ?? join(home, 'AppData', 'Local'), 'prisma-dev-nodejs', 'Data')
  return join(env.XDG_DATA_HOME ?? join(home, '.local', 'share'), 'prisma-dev-nodejs')
}

/** The plain connection string (no Prisma pool options) for a port. */
const url = (port) => `postgres://postgres:postgres@localhost:${port}/template1?sslmode=disable`

/**
 * The ports and URLs of a `prisma dev` server, from the state file it writes
 * when it starts (`<stateDir>/<name>/server.json`). That file is prisma dev's
 * own, not a documented API: if a Prisma upgrade changes it, this returns
 * null and setup tells the contributor to set the URLs by hand.
 *
 * `broken` marks a server created with one port for both databases, which an
 * old `db:start` did when core's PORT leaked into prisma dev.
 */
export const serverUrls = (name = SERVER_NAME, dir = stateDir()) => {
  const file = join(dir, name, 'server.json')
  if (!existsSync(file)) return null
  try {
    const { databasePort, shadowDatabasePort } = JSON.parse(readFileSync(file, 'utf8'))
    if (!Number.isInteger(databasePort) || !Number.isInteger(shadowDatabasePort)) return null
    return {
      database: url(databasePort),
      shadow: url(shadowDatabasePort),
      broken: databasePort === shadowDatabasePort,
    }
  } catch {
    return null
  }
}
