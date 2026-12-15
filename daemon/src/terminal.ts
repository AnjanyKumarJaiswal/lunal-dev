import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Subprocess } from 'bun'
import * as p from './params.ts'
import { MethodError, type Rpc } from './rpc.ts'

/*
 * Interactive shells, each in its own PTY (Bun's built-in, no native add-on).
 * Output goes to core as `terminal.data` events, keystrokes come back as
 * `terminal.input` notifications. A shell outlives the link to core: a blip,
 * a core restart or the sandbox pausing doesn't end it (a dev server in it
 * keeps running). Each keeps its recent output, and core picks it back up with
 * `terminal.attach`, which replays that. Shells core never comes back for are
 * closed after ORPHAN_TTL_MS without a link.
 */

const MAX_TERMINALS = 10
/** Recent output kept per shell, for core to replay after a lost link. */
const MAX_BUFFER_BYTES = 512 * 1024
/** How long shells outlive a link that doesn't come back. */
const ORPHAN_TTL_MS = 8 * 60 * 60_000

interface Session {
  proc: Subprocess
  terminal: Bun.Terminal
  chunks: Uint8Array[]
  bytes: number
}

const sessions = new Map<string, Session>()

/**
 * Bash setup for our shells: everything a login shell loads, then the
 * terminal title kept up to date like a real terminal's tab: the folder at
 * the prompt, the command while one runs. Apps that set their own title
 * (editors, agents) still do.
 */
const BASHRC = [
  '[ -r /etc/profile ] && . /etc/profile',
  // A login shell's profile, which usually loads ~/.bashrc itself; else ~/.bashrc.
  'if [ -r ~/.bash_profile ]; then . ~/.bash_profile',
  'elif [ -r ~/.bash_login ]; then . ~/.bash_login',
  'elif [ -r ~/.profile ]; then . ~/.profile',
  'elif [ -r ~/.bashrc ]; then . ~/.bashrc',
  'fi',
  `__lunal_title() { printf '\\033]0;%s\\007' "$1"; }`,
  '__lunal_at_prompt=',
  // The folder, with the home folder as ~ (spelled out: bash versions differ on ${PWD/#$HOME/~}).
  '__lunal_prompt() {',
  '  case "$PWD" in "$HOME" | "$HOME"/*) __lunal_title "~${PWD#"$HOME"}" ;; *) __lunal_title "$PWD" ;; esac',
  '  __lunal_at_prompt=1',
  '}',
  // Only the first command after a prompt: not completions, nor the prompt's own hooks.
  '__lunal_command() {',
  '  [ -n "$__lunal_at_prompt" ] && [ -z "$COMP_LINE" ] || return 0',
  '  case "$BASH_COMMAND" in __lunal_*) return 0 ;; esac',
  '  __lunal_at_prompt=',
  '  __lunal_title "${BASH_COMMAND:0:80}"',
  '}',
  "trap '__lunal_command' DEBUG",
  'PROMPT_COMMAND="${PROMPT_COMMAND:+$PROMPT_COMMAND; }__lunal_prompt"',
  '',
].join('\n')

/** Written once, where every shell can read it. */
let bashrc: string | null = null
const bashrcPath = () => {
  if (bashrc) return bashrc
  const dir = join(tmpdir(), 'lunal-daemon')
  mkdirSync(dir, { recursive: true })
  bashrc = join(dir, 'bashrc')
  writeFileSync(bashrc, BASHRC, { mode: 0o644 })
  return bashrc
}

const shell = () => (Bun.which('bash') ? ['bash', '--rcfile', bashrcPath(), '-i'] : ['sh', '-l'])

const close = (id: string) => {
  const session = sessions.get(id)
  if (!session) return
  sessions.delete(id)
  session.proc.kill('SIGHUP')
  session.terminal.close()
}

export const registerTerminal = (rpc: Rpc) => {
  rpc.on('terminal.open', async (raw) => {
    const params = p.object(raw)
    const id = p.string(params, 'id', 64)
    const cols = p.int(params, 'cols', 10, 500)
    const rows = p.int(params, 'rows', 5, 200)
    const cwd = p.optionalString(params, 'cwd')
    if (sessions.has(id)) throw new MethodError('exists', 'A terminal with that id is already open.')
    if (sessions.size >= MAX_TERMINALS) throw new MethodError('too_many', `Up to ${MAX_TERMINALS} terminals at once.`)

    const proc = Bun.spawn(shell(), {
      cwd: cwd ?? homedir(),
      env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' },
      terminal: {
        cols,
        rows,
        name: 'xterm-256color',
        data: (_terminal, data) => {
          const session = sessions.get(id)
          if (session) {
            const chunk = new Uint8Array(data)
            session.chunks.push(chunk)
            session.bytes += chunk.length
            while (session.bytes > MAX_BUFFER_BYTES && session.chunks.length > 1) session.bytes -= session.chunks.shift()!.length
          }
          rpc.emit('terminal.data', { id, data: Buffer.from(data).toString('base64') })
        },
      },
    })
    sessions.set(id, { proc, terminal: proc.terminal!, chunks: [], bytes: 0 })
    void proc.exited.then((exitCode) => {
      // Closed by us (close or a dropped link) is no news to core.
      if (sessions.get(id)?.proc !== proc) return
      sessions.delete(id)
      proc.terminal?.close()
      rpc.emit('terminal.exit', { id, code: exitCode })
    })
    return { pid: proc.pid }
  })

  rpc.on('terminal.close', async (raw) => {
    close(p.string(p.object(raw), 'id', 64))
    return null
  })

  rpc.on('terminal.attach', async (raw) => {
    const params = p.object(raw)
    const session = sessions.get(p.string(params, 'id', 64))
    if (!session) throw new MethodError('not_found', 'No such terminal.')
    session.terminal.resize(p.int(params, 'cols', 10, 500), p.int(params, 'rows', 5, 200))
    return { pid: session.proc.pid, data: Buffer.concat(session.chunks).toString('base64') }
  })

  rpc.onNotify('terminal.input', (raw) => {
    const params = p.object(raw)
    sessions.get(p.string(params, 'id', 64))?.terminal.write(p.string(params, 'data', 1024 * 1024))
  })

  rpc.onNotify('terminal.resize', (raw) => {
    const params = p.object(raw)
    sessions.get(p.string(params, 'id', 64))?.terminal.resize(p.int(params, 'cols', 10, 500), p.int(params, 'rows', 5, 200))
  })

  // The link dropping doesn't end the shells (core picks them back up), unless it never returns.
  let orphaned: ReturnType<typeof setTimeout> | null = null
  rpc.onDisconnect(() => {
    if (orphaned) clearTimeout(orphaned)
    orphaned = setTimeout(() => {
      if (rpc.linked) return
      for (const id of [...sessions.keys()]) close(id)
    }, ORPHAN_TTL_MS)
    orphaned.unref?.()
  })
}
