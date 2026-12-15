import { createHash } from 'node:crypto'
import type { Environment, Sandbox } from '../generated/prisma/client.js'
import { HttpError } from '../lib/http-error.js'
import { callSandbox } from './daemon-service.js'
import { environmentVars, repoEnvironmentVars } from './environment-service.js'
import { quote, tail } from './repo-service.js'

/*
 * An environment's setup and update scripts, run in a task's sandbox once its
 * repos (and their .env files) are there: setup, then update. A marker in the
 * sandbox, named for what they ran with (both scripts and the variables), says
 * they succeeded: a sandbox used again skips them, a changed script runs them
 * again, and a failed run tries again with the next message.
 *
 * As others do it: non-interactive (CI=1, no stdin), with the environment's
 * variables, in the repo (or the folder holding several); a failure stops the
 * task with the command's exit code and the end of its output; a script that
 * never ends (a dev server) is stopped with a word on why.
 */

const SETUP_TIMEOUT_MS = 20 * 60_000
const UPDATE_TIMEOUT_MS = 5 * 60_000
const MARKERS = '$HOME/.lunal/setup'

/** What the scripts ran with: a change runs them again in a sandbox that already ran them. */
const scriptsHash = (environment: Environment) =>
  createHash('sha256')
    .update(
      JSON.stringify({
        setup: environment.setupScript,
        update: environment.updateScript,
        vars: environmentVars(environment),
        repoVars: repoEnvironmentVars(environment),
      }),
    )
    .digest('hex')
    .slice(0, 16)

const runScript = async (
  userId: string,
  sandbox: Sandbox,
  environment: Environment,
  which: 'setup' | 'update',
) => {
  const script = which === 'setup' ? environment.setupScript : environment.updateScript
  const timeoutMs = which === 'setup' ? SETUP_TIMEOUT_MS : UPDATE_TIMEOUT_MS
  const command = [
    'set -e',
    `mkdir -p "${MARKERS}"`,
    `file="${MARKERS}/${which}.sh"`,
    // The script comes in the command's environment, not its text.
    'printf %s "$LUNAL_SCRIPT" | base64 -d > "$file"',
    `cd ${quote(sandbox.repoPath ?? '/home/user')}`,
    'exec bash -e "$file" 2>&1 </dev/null',
  ].join('\n')
  const result = await callSandbox(
    userId,
    sandbox.id,
    'exec',
    {
      command,
      env: {
        ...environmentVars(environment),
        // Package managers and installers don't stop to ask.
        CI: '1',
        DEBIAN_FRONTEND: 'noninteractive',
        LUNAL_SCRIPT: Buffer.from(script).toString('base64'),
      },
      timeoutMs,
    },
    { timeoutMs: timeoutMs + 15_000 },
  )
  const output = tail(`${result.stdout}${result.stderr}`.trim(), 1500)
  if (result.timedOut) {
    throw new HttpError(
      422,
      'script_timeout',
      `The ${which} script didn't finish in ${timeoutMs / 60_000} minutes. Scripts must end: start servers (pnpm dev) from the task, not here.${output ? `\n\n${output}` : ''}`,
    )
  }
  if (result.exitCode !== 0) {
    throw new HttpError(
      422,
      'script_failed',
      `The ${which} script failed (exit ${result.exitCode}). Fix it in the environment, then send a message to try again.${output ? `\n\n${output}` : ''}`,
    )
  }
}

/** Runs the environment's scripts in the sandbox, unless they've already run there with what they have now. */
export const runEnvironmentScripts = async (
  userId: string,
  sandbox: Sandbox,
  environment: Environment | null,
  setPhase: (phase: string) => Promise<unknown>,
) => {
  if (!environment) return
  const scripts = (['setup', 'update'] as const).filter((which) =>
    (which === 'setup' ? environment.setupScript : environment.updateScript).trim(),
  )
  if (!scripts.length) return

  const marker = `${MARKERS}/done-${scriptsHash(environment)}`
  const check = await callSandbox(userId, sandbox.id, 'exec', { command: `test -f "${marker}"`, timeoutMs: 15_000 })
  if (check.exitCode === 0) return

  for (const which of scripts) {
    await setPhase(which === 'setup' ? 'Running the setup script' : 'Running the update script')
    await runScript(userId, sandbox, environment, which)
  }
  await callSandbox(userId, sandbox.id, 'exec', { command: `mkdir -p "${MARKERS}" && touch "${marker}"`, timeoutMs: 15_000 })
}
