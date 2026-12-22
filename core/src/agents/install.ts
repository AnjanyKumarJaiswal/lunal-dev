import type { Credentials } from '../sandbox/types.js'
import type { AgentRuntime } from './types.js'

/*
 * Installing agents in a sandbox, and keeping them new. A sandbox lives for
 * weeks, and an agent installed on its first day wouldn't know the models that
 * came out since. So those that install their newest version (`latest`) are
 * installed again once theirs is a week old. A marker file in the sandbox says
 * when that was, and which update it was.
 */

const WEEK_MS = 7 * 24 * 60 * 60_000
/** Exit codes of the check: it's there but old, or it isn't there. Any other failure counts as missing. */
export const OUTDATED = 3
const MISSING = 4

/** The week it is, as a number: a sandbox is asked once in each. */
export const weekOf = (now = Date.now()) => String(Math.floor(now / WEEK_MS))

const value = (command: string | ((c: Credentials) => string), credentials: Credentials) =>
  typeof command === 'function' ? command(credentials) : command

const marker = (runtime: AgentRuntime) => `"$HOME/.lunal/agents/${runtime.kind}"`
/** Where an SDK's updates go: a folder each, as the daemon has the one before it loaded. */
const sdkHome = (runtime: AgentRuntime, week: string) => `.lunal/sdk/${runtime.kind}/${week}`

/** Whether the agent is there at all. */
export const presentCommand = (runtime: AgentRuntime, credentials: Credentials) =>
  runtime.installed ? value(runtime.installed, credentials) : `command -v ${runtime.command} >/dev/null 2>&1`

/** Whether it's there and new enough; prints the update it's on, if any. */
export const checkCommand = (runtime: AgentRuntime, credentials: Credentials) =>
  runtime.latest
    ? [
        `{ ${presentCommand(runtime, credentials)}\n} || exit ${MISSING}`,
        `[ -n "$(find ${marker(runtime)} -mtime -7 2>/dev/null)" ] || exit ${OUTDATED}`,
        `cat ${marker(runtime)}`,
      ].join('\n')
    : presentCommand(runtime, credentials)

const marked = (runtime: AgentRuntime, install: string, week: string) =>
  `( ${install}\n) || exit 1\nmkdir -p "$HOME/.lunal/agents" && printf %s '${week}' > ${marker(runtime)} || true`

/** Installs it where it's missing. */
export const installCommand = (runtime: AgentRuntime, credentials: Credentials) =>
  runtime.latest ? marked(runtime, value(runtime.install, credentials), '') : value(runtime.install, credentials)

/** Brings it to its newest version. An SDK goes beside the ones before; those over two weeks old are removed. */
export const updateCommand = (runtime: AgentRuntime, credentials: Credentials, week: string) =>
  marked(
    runtime,
    runtime.sdk
      ? [
          `npm install -g --prefix "$HOME/${sdkHome(runtime, week)}" --no-fund --no-audit --loglevel=error ${runtime.sdk} || exit 1`,
          `find "$HOME/.lunal/sdk/${runtime.kind}" -mindepth 1 -maxdepth 1 -mtime +13 -exec rm -rf {} + || true`,
        ].join('\n')
      : value(runtime.install, credentials),
    week,
  )

/**
 * What the daemon is told of an update. It restarts a chat's agent when its
 * settings change, so chats open since before the update move to it.
 */
export const updateEnv = (runtime: AgentRuntime, week: string | undefined): Record<string, string> =>
  !runtime.latest || !week || !/^\d+$/.test(week)
    ? {}
    : runtime.sdk
      ? { LUNAL_SDK_ROOT: `~/${sdkHome(runtime, week)}/lib/node_modules` }
      : { LUNAL_AGENT_UPDATED: week }
