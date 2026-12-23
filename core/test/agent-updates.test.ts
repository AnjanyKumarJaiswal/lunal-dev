import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OUTDATED, checkCommand, installCommand, updateCommand, updateEnv } from '../src/agents/install.js'
import type { AgentRuntime } from '../src/agents/types.js'
import { codex, copilot, cursor, gemini, goose, kimi, kiro, muse, opencode, pi, qwen } from '../src/agents/more.js'

let home: string
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'lunal-agent-'))
  mkdirSync(join(home, 'bin'))
})
afterEach(() => rmSync(home, { recursive: true, force: true }))

const script = (name: string, body: string) => writeFileSync(join(home, 'bin', name), `#!/bin/sh\n${body}\n`, { mode: 0o755 })
const sh = (command: string) => {
  try {
    return {
      code: 0,
      out: execFileSync('/bin/sh', ['-c', command], {
        env: { HOME: home, PATH: `${home}/bin:/usr/bin:/bin` },
        stdio: ['ignore', 'pipe', 'ignore'],
      }).toString(),
    }
  } catch (error) {
    return { code: (error as { status: number }).status, out: '' }
  }
}
const age = (path: string, days: number) => {
  const at = Date.now() / 1000 - days * 86_400
  utimesSync(path, at, at)
}
const cli: AgentRuntime = {
  kind: 'codex',
  command: 'codex',
  latest: true,
  install: 'printf "#!/bin/sh\\n" > "$HOME/bin/codex"; chmod +x "$HOME/bin/codex"',
  env: () => ({}),
}

describe('agents in a sandbox', () => {
  it('are installed when missing, fine for a week, then updated', () => {
    const marker = join(home, '.lunal/agents/codex')
    const check = () => sh(checkCommand(cli, {}))
    expect([0, OUTDATED]).not.toContain(check().code)
    expect(sh(installCommand(cli, {})).code).toBe(0)
    expect(check()).toEqual({ code: 0, out: '' })
    age(marker, 6)
    expect(check().code).toBe(0)
    age(marker, 8)
    expect(check().code).toBe(OUTDATED)
    expect(sh(updateCommand(cli, {}, '2972')).code).toBe(0)
    expect(check()).toEqual({ code: 0, out: '2972' })
    expect(updateEnv(cli, '2972')).toEqual({ LUNAL_AGENT_UPDATED: '2972' })
  })

  it('from before updates were noted count as old', () => {
    script('codex', '')
    expect(sh(checkCommand(cli, {})).code).toBe(OUTDATED)
  })

  it('stay as they are when an update fails', () => {
    script('codex', '')
    expect(sh(updateCommand({ ...cli, install: 'exit 1' }, {}, '2972')).code).not.toBe(0)
    expect(existsSync(join(home, '.lunal/agents/codex'))).toBe(false)
  })

  it('that the daemon loads itself are updated beside the old one', () => {
    script('npm', 'echo "$@" > "$HOME/npm-args"')
    const old = join(home, '.lunal/sdk/pi/2900')
    const recent = join(home, '.lunal/sdk/pi/2971')
    for (const path of [old, recent]) mkdirSync(path, { recursive: true })
    age(old, 40)
    expect(sh(updateCommand(pi.runtime, {}, '2972')).code).toBe(0)
    expect(readFileSync(join(home, 'npm-args'), 'utf8')).toContain(`--prefix ${home}/.lunal/sdk/pi/2972 `)
    expect(existsSync(old)).toBe(false)
    expect(existsSync(recent)).toBe(true)
    expect(updateEnv(pi.runtime, '2972')).toEqual({ LUNAL_SDK_ROOT: '~/.lunal/sdk/pi/2972/lib/node_modules' })
  })

  it('are all kept new', () => {
    for (const agent of [codex, copilot, cursor, gemini, goose, kimi, kiro, muse, opencode, pi, qwen])
      expect(agent.runtime.latest, agent.info.id).toBe(true)
  })
})

describe('models that came out since', () => {
  const model = (id: string, label = id) => ({ id, label })
  const registry = {
    openai: {
      models: Object.fromEntries(
        [
          ['gpt-a', '2026-10-01'],
          ['gpt-b', '2026-11-01'],
          ['gpt-b-mini', '2026-10-20'],
          ['gpt-c', '2026-12-20'],
        ].map(([id, release_date]) => [id, { id, release_date }]),
      ),
    },
  }
  const load = async (body: unknown) => {
    vi.resetModules()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => (body ? new Response(JSON.stringify(body)) : new Response('', { status: 500 }))),
    )
    return (await import('../src/agents/models.js')).withNewer
  }
  afterEach(() => vi.unstubAllGlobals())

  it('are added after the first, without those the agent left out', async () => {
    const withNewer = await load(registry)
    const saved = [model('gpt-b'), model('gpt-a')]
    const listed = ['gpt-c', 'gpt-b', 'gpt-b-mini', 'gpt-unknown', 'gpt-a'].map((id) => model(id))
    const merged = await withNewer(saved, listed)
    expect(merged.map((m) => m.id)).toEqual(['gpt-b', 'gpt-c', 'gpt-a'])
    expect(await withNewer(merged, listed)).toBe(merged)
  })

  it('are found under an agent’s own provider name', async () => {
    const withNewer = await load(registry)
    const merged = await withNewer([model('openai-codex/gpt-b')], [model('openai-codex/gpt-c')])
    expect(merged.map((m) => m.id)).toEqual(['openai-codex/gpt-b', 'openai-codex/gpt-c'])
  })

  it('are left for the agent when dates can’t be read', async () => {
    const saved = [model('gpt-b')]
    expect(await (await load(null))(saved, [model('gpt-c')])).toBe(saved)
    expect(await (await load(registry))([model('own-name')], [model('gpt-c')])).toHaveLength(1)
  })
})
