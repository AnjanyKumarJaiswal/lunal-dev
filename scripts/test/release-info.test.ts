import { describe, expect, it } from 'vitest'
import { releaseInfo, releaseNotes } from '../release-info.mjs'

const changelog = '## web 1.2.3 - 2026-12-20\n\n- Web update\n\n## cli 2.0.0 - 2026-12-20\n\n- CLI update\n'

const read =
  (overrides: Record<string, string> = {}) =>
  (path: string) =>
    overrides[path] ?? (path === 'CHANGELOG.md' ? changelog : JSON.stringify({ version: path === 'cli/package.json' ? '2.0.0' : '1.2.3' }))

describe('release metadata', () => {
  it('reads notes for each product independently', () => {
    expect(releaseInfo('web', read())).toEqual({ version: '1.2.3', notes: '- Web update' })
    expect(releaseInfo('cli', read())).toEqual({ version: '2.0.0', notes: '- CLI update' })
  })

  it('rejects a web release whose daemon version differs', () => {
    expect(() => releaseInfo('web', read({ 'daemon/package.json': '{"version":"1.2.2"}' }))).toThrow('daemon/package.json must use 1.2.3')
  })

  it('rejects missing, duplicate, or empty notes for the exact version', () => {
    expect(() => releaseNotes(changelog, 'web', '1.2.30')).toThrow('Expected one')
    expect(() => releaseNotes(changelog + '\n' + changelog, 'cli', '2.0.0')).toThrow('Expected one')
    expect(() => releaseNotes('## web 1.2.3 - 2026-12-20\n\n<!-- Fill in later -->\n', 'web', '1.2.3')).toThrow('Add release notes')
  })

  it('rejects placeholder dates and strips comments from otherwise valid notes', () => {
    expect(() => releaseNotes('## web 1.2.3 - TBD\n\n- Web update\n', 'web', '1.2.3')).toThrow('Expected one')
    expect(releaseNotes('## web 1.2.3 - 2026-12-20\n\n- Web update <!-- internal note -->\n', 'web', '1.2.3')).toBe('- Web update')
  })
})
