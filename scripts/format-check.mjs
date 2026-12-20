import { execFileSync, spawnSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })

function defaultBase() {
  try {
    return execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return 'HEAD'
  }
}

const base = process.argv[2] || process.env.FORMAT_BASE || defaultBase()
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
  const result = spawnSync(process.execPath, [formatter, '--check', '--no-error-on-unmatched-pattern', '--', ...files], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
