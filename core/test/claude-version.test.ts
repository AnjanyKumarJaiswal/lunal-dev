import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { claudeCode } from '../src/agents/definitions.js'

let bin: string
beforeEach(() => void (bin = mkdtempSync(join(tmpdir(), 'lunal-claude-'))))
afterEach(() => rmSync(bin, { recursive: true, force: true }))

const script = (name: string, body: string) => {
  writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`)
  chmodSync(join(bin, name), 0o755)
}
const passes = (command: string) => {
  try {
    execFileSync('/bin/sh', ['-c', command], { env: { PATH: `${bin}:/usr/bin:/bin` }, stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const installed = claudeCode.runtime.installed as string
const install = claudeCode.runtime.install as string

describe('Claude Code in a sandbox', () => {
  it.each([
    ['2.1.341', false],
    ['2.1.99', false],
    ['2.1.354', true],
    ['2.1.1000', true],
    ['2.2.0', true],
  ])('%s is new enough: %s', (version, expected) => {
    script('claude', `echo "${version} (Claude Code)"`)
    expect(passes(installed)).toBe(expected)
  })

  it('restarts open chats when the version asked for changes, whichever key they use', () => {
    const env = claudeCode.runtime.env as (c: Record<string, string>) => Record<string, string>
    const version = /\d+\.\d+\.\d+/.exec(installed)![0]
    expect(env({ apiKey: 'sk-ant-oat-x' })).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 'sk-ant-oat-x', LUNAL_CLAUDE_CODE_VERSION: version })
    expect(env({ apiKey: 'sk-ant-api-x' })).toEqual({ ANTHROPIC_API_KEY: 'sk-ant-api-x', LUNAL_CLAUDE_CODE_VERSION: version })
  })

  it('is installed when missing', () => expect(passes(installed)).toBe(false))

  it('keeps an older one when the update fails, and fails with none', () => {
    script('npm', 'exit 1')
    expect(passes(install)).toBe(false)
    script('claude', 'echo 2.1.341')
    expect(passes(install)).toBe(true)
  })
})
