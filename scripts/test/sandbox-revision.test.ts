import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const guard = fileURLToPath(new URL('../../.github/scripts/check-sandbox-revision.sh', import.meta.url))

it.skipIf(process.platform === 'win32')('accepts unrelated changes and rejects superseded or off-main builds', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'lunal-sandbox-revision-'))
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const check = (revision: string, tip: string) => spawnSync('bash', [guard, revision, tip], { cwd, encoding: 'utf8' })

  try {
    git('init', '-q', '-b', 'main')
    git('config', 'user.name', 'Sandbox test')
    git('config', 'user.email', 'sandbox@example.invalid')
    git('commit', '--allow-empty', '-qm', 'base')
    const build = git('rev-parse', 'HEAD')
    writeFileSync(join(cwd, 'README.md'), 'unrelated\n')
    git('add', '.')
    git('commit', '-qm', 'documentation change')
    expect(check(build, 'HEAD').status).toBe(0)

    git('switch', '-qc', 'docs', build)
    writeFileSync(join(cwd, 'notes.md'), 'from an older branch\n')
    git('add', '.')
    git('commit', '-qm', 'more documentation')
    git('switch', '-q', 'main')
    mkdirSync(join(cwd, 'daemon'))
    writeFileSync(join(cwd, 'daemon', 'input.ts'), 'export {}\n')
    git('add', '.')
    git('commit', '-qm', 'daemon change')
    const daemonBuild = git('rev-parse', 'HEAD')
    git('merge', '-q', '--no-ff', 'docs', '-m', 'unrelated merge')
    expect(check(daemonBuild, 'HEAD').status).toBe(0)
    expect(check(build, 'HEAD').status).toBe(1)
    git('revert', '--no-edit', daemonBuild)
    expect(check(build, 'HEAD').status).toBe(1)

    git('switch', '-qc', 'other', build)
    git('commit', '--allow-empty', '-qm', 'off-main build')
    expect(check('HEAD', 'main').status).toBe(1)
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
