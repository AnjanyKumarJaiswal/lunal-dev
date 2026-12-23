import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { blaxelProvider, TOOLS_COMMAND } from '../src/sandbox/providers/blaxel.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Blaxel create', () => {
  /** Blaxel's API, with the tools step answering `tools`. */
  const fakeBlaxel = (tools: () => Response) => {
    const sent: { url: string; body: Record<string, any> }[] = []
    vi.stubGlobal('fetch', async (input: URL | string, init: RequestInit = {}) => {
      const url = String(input)
      if (init.method === 'POST') sent.push({ url, body: JSON.parse(String(init.body)) })
      if (url.endsWith('/process')) return tools()
      return Response.json({ metadata: { name: 'lunal-abc', url: 'https://box.example' }, status: 'DEPLOYED' })
    })
    return sent
  }
  const create = () =>
    blaxelProvider.create({ apiKey: 'key', workspace: 'ws' }, { sandboxId: 'abc', timeoutMs: 60_000, pauseWhenIdle: true, labels: {} })

  test('starts from the Debian image, then adds the tools it lacks', async () => {
    const sent = fakeBlaxel(() => Response.json({ exitCode: 0 }))
    await expect(create()).resolves.toEqual({ externalId: 'lunal-abc', state: 'RUNNING' })
    expect(sent.map(({ url }) => url)).toEqual(['https://api.blaxel.ai/v0/sandboxes', 'https://box.example/process'])
    expect(sent[0]!.body.spec.runtime.image).toBe('blaxel/ts-app:latest')
    expect(sent[1]!.body.command).toBe(TOOLS_COMMAND)
  })

  test('a failed tools step warns, and the sandbox still starts', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    fakeBlaxel(() => Response.json({ exitCode: 1, stderr: 'no network' }))
    await expect(create()).resolves.toMatchObject({ state: 'RUNNING' })
    expect(warn).toHaveBeenCalledWith('[blaxel] tools not installed', 'lunal-abc', 'no network')
  })
})

describe('TOOLS_COMMAND', () => {
  let folder: string
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'lunal-tools-'))
    writeFileSync(join(folder, 'calls'), '')
  })
  afterEach(() => rmSync(folder, { recursive: true, force: true }))

  /** Runs it where only `commands` exist, each noting how it was called (and ending with its given code). */
  const run = (commands: Record<string, number>) => {
    for (const [name, code] of Object.entries({ ...commands, tail: 0 })) {
      const script =
        name === 'tail'
          ? '#!/bin/sh\nexec /usr/bin/tail "$@"\n'
          : `#!/bin/sh\necho "${name} $*" >> ${folder}/calls\necho "${name} said"\nexit ${code}\n`
      writeFileSync(join(folder, name), script)
      chmodSync(join(folder, name), 0o755)
    }
    const result = spawnSync('/bin/sh', ['-c', TOOLS_COMMAND.replaceAll('/tmp/', `${folder}/`)], {
      env: { PATH: folder },
      encoding: 'utf8',
    })
    return { code: result.status, stderr: result.stderr, calls: readFileSync(join(folder, 'calls'), 'utf8') }
  }
  const SYSTEM = Object.fromEntries(
    ['curl', 'pgrep', 'rg', 'jq', 'python3', 'pip3', 'unzip', 'xz', 'lsof', 'less'].map((name) => [name, 0]),
  )

  test('installs what a bare Debian image lacks', () => {
    const { code, calls } = run({ 'apt-get': 0, npm: 0 })
    expect(code).toBe(0)
    expect(calls).toMatch(/apt-get .*update/)
    expect(calls).toMatch(/apt-get .*install .*\bcurl procps\b/)
    expect(calls).toMatch(/npm install -g .*pnpm yarn/)
  })

  test('does nothing when it is all there, or without apt', () => {
    expect(run({ 'apt-get': 0, npm: 0, pnpm: 0, yarn: 0, ...SYSTEM })).toMatchObject({ code: 0, calls: '' })
    rmSync(join(folder, 'apt-get'))
    rmSync(join(folder, 'pnpm'))
    expect(run({ npm: 0 })).toMatchObject({ code: 0, calls: '' })
  })

  test('says what failed, and still does the rest', () => {
    const { code, stderr, calls } = run({ 'apt-get': 100, npm: 0 })
    expect(code).toBe(1)
    expect(stderr).toContain('apt-get said')
    expect(calls).toContain('npm install -g')
  })
})
