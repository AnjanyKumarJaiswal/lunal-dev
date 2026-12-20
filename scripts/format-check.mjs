import { execFileSync, spawnSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim())
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })

function defaultBase() {
  try {
    return execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    console.log('No origin/main merge base. Formatting will consider local changes since HEAD.')
    return 'HEAD'
  }
}

const args = process.argv.slice(2)
const mode = args.includes('--write') ? '--write' : '--check'
const requested = args.find((arg) => arg !== '--write') || process.env.FORMAT_BASE
const base = requested && !/^0+$/.test(requested) ? requested : defaultBase()
const commit = git('rev-parse', '--verify', '--end-of-options', `${base}^{commit}`).trim()
const changed = git('diff', '--name-only', '--diff-filter=ACMRT', '-z', commit, '--')
const untracked = git('ls-files', '--others', '--exclude-standard', '-z')
const sources = [...new Set((changed + untracked).split('\0'))].filter(
  (path) => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(path) && lstatSync(path, { throwIfNoEntry: false })?.isFile(),
)

if (sources.length === 0) {
  console.log('No changed JavaScript or TypeScript files to format-check.')
} else {
  const formatter = fileURLToPath(new URL('../node_modules/oxfmt/bin/oxfmt', import.meta.url))
  const files = sources.map((path) => `./${path}`)
  const result = spawnSync(process.execPath, [formatter, mode, '--no-error-on-unmatched-pattern', '--', ...files], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
