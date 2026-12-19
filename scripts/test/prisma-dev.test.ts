import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { serverUrls, stateDir } from '../lib/prisma-dev.mjs'

describe('stateDir', () => {
  test('follows each platform’s data folder', () => {
    expect(stateDir({}, 'darwin', '/Users/me')).toBe('/Users/me/Library/Application Support/prisma-dev-nodejs')
    expect(stateDir({}, 'linux', '/home/me')).toBe('/home/me/.local/share/prisma-dev-nodejs')
    expect(stateDir({ XDG_DATA_HOME: '/data' }, 'linux', '/home/me')).toBe('/data/prisma-dev-nodejs')
    expect(stateDir({ LOCALAPPDATA: 'C:/Users/me/AppData/Local' }, 'win32', 'C:/Users/me')).toContain('prisma-dev-nodejs')
  })
})

describe('serverUrls', () => {
  let dir = ''
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  const server = (contents: string) => {
    dir = mkdtempSync(join(tmpdir(), 'prisma-dev-'))
    mkdirSync(join(dir, 'cloud'))
    writeFileSync(join(dir, 'cloud', 'server.json'), contents)
  }

  test('reads both ports from the server’s state file', () => {
    server(JSON.stringify({ name: 'cloud', databasePort: 51214, shadowDatabasePort: 51215 }))
    expect(serverUrls('cloud', dir)).toEqual({
      database: 'postgres://postgres:postgres@localhost:51214/template1?sslmode=disable',
      shadow: 'postgres://postgres:postgres@localhost:51215/template1?sslmode=disable',
      broken: false,
    })
  })

  test('flags a server created with one port for both databases', () => {
    server(JSON.stringify({ databasePort: 4000, shadowDatabasePort: 4000 }))
    expect(serverUrls('cloud', dir)).toMatchObject({ broken: true })
  })

  test('is null for a server that never ran, or a state file it can’t read', () => {
    server('{ not json')
    expect(serverUrls('cloud', dir)).toBeNull()
    expect(serverUrls('other', dir)).toBeNull()
    writeFileSync(join(dir, 'cloud', 'server.json'), JSON.stringify({ databasePort: '51214' }))
    expect(serverUrls('cloud', dir)).toBeNull()
  })
})
