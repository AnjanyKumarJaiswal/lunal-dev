import { spawnSync } from 'node:child_process'

const color = process.stdout.isTTY && !process.env.NO_COLOR
const paint = (code) => (text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text)
export const bold = paint(1)
export const dim = paint(2)
export const red = paint(31)
export const green = paint(32)
export const yellow = paint(33)

export const ok = (text) => console.log(`${green('✓')} ${text}`)
export const warn = (text) => console.log(`${yellow('!')} ${text}`)
export const fail = (text) => console.log(`${red('✗')} ${text}`)
export const step = (text) => console.log(`\n${bold(text)}`)

/** Runs a command with its output shown. Returns whether it succeeded. */
export const run = (command, args, options = {}) =>
  spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32', ...options }).status === 0

/** A command's trimmed stdout, or null if it can't run. */
export const output = (command, args, options = {}) => {
  const result = spawnSync(command, args, { encoding: 'utf8', shell: process.platform === 'win32', ...options })
  return result.status === 0 ? result.stdout.trim() : null
}

/** Text with the password of every URL in it replaced by ***. */
export const hideSecrets = (text) => text.replace(/([a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:)[^\s@/]+@/gi, '$1***@')

/**
 * Runs a command like `run`, but its output goes through `hideSecrets` before
 * it's shown: for tools that print connection strings with passwords in them.
 */
export const runHidden = (command, args, options = {}) => {
  const result = spawnSync(command, args, { encoding: 'utf8', shell: process.platform === 'win32', ...options })
  if (result.stdout) process.stdout.write(hideSecrets(result.stdout))
  if (result.stderr) process.stderr.write(hideSecrets(result.stderr))
  return result.status === 0
}
