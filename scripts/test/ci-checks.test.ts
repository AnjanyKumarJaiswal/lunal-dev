import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const format = fileURLToPath(new URL('../format-check.mjs', import.meta.url))
const changes = fileURLToPath(new URL('../../.github/scripts/ci-changes.sh', import.meta.url))

function inRepo(
  run: (repo: string, base: string, write: (path: string, text: string) => void, git: (...args: string[]) => string) => void,
) {
  const repo = mkdtempSync(join(tmpdir(), 'lunal-ci-checks-'))
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
  const write = (path: string, text: string) => {
    const file = join(repo, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }

  try {
    git('init', '-q')
    git('config', 'user.name', 'CI tests')
    git('config', 'user.email', 'ci@example.invalid')
    write('src/legacy.ts', 'export const legacy= true;\n')
    git('add', '.')
    git('commit', '-qm', 'base')
    run(repo, git('rev-parse', 'HEAD'), write, git)
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}

it('checks and fixes changed source from a subdirectory, even with an initial-push SHA', () => {
  inRepo((repo, base, write, git) => {
    git('update-ref', 'refs/remotes/origin/main', base)
    copyFileSync(new URL('../../.oxfmtrc.json', import.meta.url), join(repo, '.oxfmtrc.json'))
    const check = (...args: string[]) =>
      spawnSync(process.execPath, [format, ...args], {
        cwd: join(repo, 'src'),
        env: { ...process.env, FORMAT_BASE: '0'.repeat(40) },
        encoding: 'utf8',
      })
    expect(check().status).toBe(0)
    write('src/new file.ts', 'export const changed= true;\n')
    expect(check().stdout).toContain('new file.ts')
    expect(check().status).toBe(1)
    expect(check('--write').status).toBe(0)
    expect(check().status).toBe(0)
  })
})

it.skipIf(process.platform === 'win32')(
  'routes workflow-only changes and runs every integration check when the base is unavailable',
  () => {
    inRepo((repo, base, write, git) => {
      write('.github/actionlint.yml', 'self-hosted-runner: {}\n')
      git('add', '.')
      git('commit', '-qm', 'workflow config')
      const detect = (sha: string) => {
        const output = join(repo, 'outputs')
        writeFileSync(output, '')
        execFileSync('bash', [changes], {
          cwd: repo,
          env: { ...process.env, BASE_SHA: sha, GITHUB_OUTPUT: output },
        })
        return readFileSync(output, 'utf8')
      }
      expect(detect(base)).toBe('migrations=false\nsandbox=false\nworkflows=true\n')
      expect(detect('0'.repeat(40))).toBe('migrations=true\nsandbox=true\nworkflows=true\n')
    })
  },
)
