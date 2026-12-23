import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DESKTOP_DISPLAY, xdotoolArgs, type DesktopAction } from '@lunal/shared'
import * as p from './params.ts'
import { MethodError, type Rpc } from './rpc.ts'

/*
 * The sandbox's desktop, for the agent's desktop tools (agents/lunal-tools.ts):
 * the same screen the user watches in the Desktop view. Core starts it (it has
 * the script and the password, see desktop-service.ts); looking and input
 * happen here, straight on its display.
 */

/** Longer than core gives the start itself: installing the desktop takes a while on a bare image. */
const START_TIMEOUT_MS = 330_000
const COMMAND_TIMEOUT_MS = 60_000
/** Screenshots are scaled to fit this: a model shrinks a bigger picture itself, and its clicks would then land off. */
const MAX_EDGE = 1280

const NOT_RUNNING = 'The desktop isn’t running. Start it first.'

let core: Rpc | null = null
const waiting = new Map<string, (error: string | null) => void>()

export const registerDesktop = (rpc: Rpc) => {
  core = rpc
  rpc.onNotify('desktop.started', (raw) => {
    const params = p.object(raw)
    const id = p.string(params, 'id', 64)
    const done = waiting.get(id)
    waiting.delete(id)
    done?.(p.optionalString(params, 'error', 4000) ?? null)
  })
  // Core forgot what it was starting.
  rpc.onDisconnect(() => {
    for (const done of waiting.values()) done('The sandbox lost its connection to Lunal. Try again.')
    waiting.clear()
  })
}

/** Where a program is, on the PATH as it is now (a login shell's, once an agent has started). */
const find = (program: string) => Bun.which(program, { PATH: process.env.PATH ?? '' })

/** Runs a program on the desktop's display and gives its output. Throws with what it said when it fails. */
const onDisplay = async (program: string, args: string[] = []) => {
  const path = find(program)
  if (!path) throw new MethodError('desktop_not_running', NOT_RUNNING)
  const proc = Bun.spawn([path, ...args], {
    env: { ...process.env, DISPLAY: DESKTOP_DISPLAY },
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: COMMAND_TIMEOUT_MS,
  })
  const [stdout, stderr, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited])
  if (code === 0) return stdout
  if (/open display/i.test(stderr)) throw new MethodError('desktop_not_running', NOT_RUNNING)
  throw new MethodError('desktop_failed', stderr.trim().slice(-300) || `${program} failed.`)
}

export interface Size {
  width: number
  height: number
}

/** The screen's size now (the user's viewer resizes it to fit their panel). */
export const screenSize = async (): Promise<Size> => {
  const match = /dimensions:\s+(\d+)x(\d+)/.exec(await onDisplay('xdpyinfo'))
  if (!match) throw new MethodError('desktop_failed', 'Couldn’t read the screen’s size.')
  return { width: Number(match[1]), height: Number(match[2]) }
}

/** The size a screenshot of a screen comes in. */
export const shownSize = ({ width, height }: Size): Size => {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Starts the desktop, unless it's on already. */
export const startDesktop = async () => {
  if (
    await screenSize().then(
      () => true,
      () => false,
    )
  )
    return
  if (!core?.linked) throw new MethodError('not_connected', 'The sandbox isn’t connected to Lunal right now. Try again in a moment.')
  if (!core.desktopStart)
    throw new MethodError(
      'unsupported',
      'This Lunal server can’t start the desktop for an agent yet. Ask the user to open the Desktop view, then go on.',
    )
  const id = crypto.randomUUID()
  const error = await new Promise<string | null>((resolve) => {
    const timer = setTimeout(() => {
      waiting.delete(id)
      resolve('The desktop didn’t start in time.')
    }, START_TIMEOUT_MS)
    waiting.set(id, (reason) => {
      clearTimeout(timer)
      resolve(reason)
    })
    core!.emit('desktop.start', { id })
  })
  if (error) throw new MethodError('desktop_failed', error)
}

/** A JPEG of the screen, base64, at its shown size, and the real size it was taken at. */
export const screenshot = async () => {
  const screen = await screenSize()
  const shown = shownSize(screen)
  const folder = await mkdtemp(join(tmpdir(), 'lunal-screen-'))
  try {
    const file = join(folder, 'screen.jpg')
    await onDisplay('import', ['-window', 'root', '-resize', `${shown.width}x${shown.height}!`, '-quality', '75', file])
    return { base64: (await readFile(file)).toString('base64'), screen, shown }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

/** Mouse and keyboard input, in the screen's own pixels. */
export const act = async (action: DesktopAction) => {
  await onDisplay('xdotool', xdotoolArgs(action))
}

/** Opens a page in the desktop's browser: a new tab when it's open already. */
export const openPage = async (url: string) => {
  await screenSize()
  const browser = find('chromium')
  if (!browser) throw new MethodError('desktop_failed', 'The desktop has no browser.')
  // Its own session, so it stays when the daemon is replaced.
  Bun.spawn([find('setsid') ?? 'setsid', browser, '--no-first-run', '--no-default-browser-check', '--password-store=basic', url], {
    env: { ...process.env, DISPLAY: DESKTOP_DISPLAY },
    stdin: 'ignore',
    stdout: 'ignore',
    stderr: 'ignore',
  }).unref()
}
