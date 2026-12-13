import { randomUUID } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type RawData, type WebSocket } from 'ws'
import { z } from 'zod'
import { clerkEnabled, env } from '../config/env.js'
import { clerk } from '../lib/clerk.js'
import { HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { callDaemon, followDaemon, notifyDaemon } from './daemon-gateway.js'
import { ensureDaemon } from './daemon-service.js'
import { sandboxToucher, withSandboxAwake } from './sandbox-service.js'
import { getOrProvisionUser } from './user-service.js'

/*
 * Interactive terminals: browser (xterm.js) ⇄ WebSocket ⇄ here ⇄ the
 * sandbox's daemon, which runs the shell in a PTY.
 *
 * Browsers can't set headers on a WebSocket, so the Clerk token arrives as
 * the first message and is verified exactly like an HTTP request's.
 *
 * Client → server (text, JSON):
 *   { type: 'auth', token, cols, rows }   first message, within AUTH_TIMEOUT_MS
 *   { type: 'input', data }               keystrokes / paste
 *   { type: 'resize', cols, rows }
 * Server → client:
 *   binary frames                         terminal output
 *   { type: 'ready' } | { type: 'exit', code } | { type: 'error', message }
 */

const PATH = /^\/api\/tasks\/([^/?]{1,64})\/terminal$/
const AUTH_TIMEOUT_MS = 10_000
const MAX_MESSAGE_BYTES = 64 * 1024
const MAX_TERMINALS_PER_USER = 5

const size = { cols: z.number().int().min(10).max(500), rows: z.number().int().min(5).max(200) }
const clientMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('auth'), token: z.string().min(1).max(8192), ...size }),
  z.object({ type: z.literal('input'), data: z.string().max(MAX_MESSAGE_BYTES) }),
  z.object({ type: z.literal('resize'), ...size }),
])

// From the daemon: checked before use.
const dataEvent = z.object({ id: z.string(), data: z.string() })
const exitEvent = z.object({ id: z.string(), code: z.number().int().nullable() })

const openByUser = new Map<string, number>()

const send = (socket: WebSocket, message: object) => {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message))
}

/** Sends a final status message and closes. */
const fail = (socket: WebSocket, message: string) => {
  send(socket, { type: 'error', message })
  socket.close(1008, 'error')
}

/** Same checks as requireAuth, for a token that didn't come in a header. */
const authenticate = async (token: string) => {
  if (!clerkEnabled) return null
  const state = await clerk.authenticateRequest(
    new Request('http://localhost/api/terminal', { headers: { authorization: `Bearer ${token}` } }),
    { authorizedParties: env.WEB_ORIGINS, acceptsToken: 'session_token' },
  )
  const auth = state.toAuth()
  if (!auth?.isAuthenticated || !auth.userId) return null
  const user = await getOrProvisionUser(auth.userId)
  if (!user || user.blocked || !user.emailVerified) return null
  return user
}

const errorMessage = (error: unknown) =>
  error instanceof HttpError ? error.message : 'Couldn’t open a terminal in this sandbox.'

const handleConnection = (socket: WebSocket, taskId: string) => {
  /** This terminal's id on the daemon. */
  const id = randomUUID()
  let sandboxId: string | null = null
  let opened = false
  let unfollow: (() => void) | null = null
  /** Typing keeps a sandbox that pauses when idle awake. */
  let touch: (() => void) | null = null
  let userId: string | null = null
  let starting = false

  const authTimer = setTimeout(() => fail(socket, 'Authentication timed out.'), AUTH_TIMEOUT_MS)

  const start = async (token: string, cols: number, rows: number) => {
    starting = true
    const user = await authenticate(token).catch(() => null)
    clearTimeout(authTimer)
    if (!user) return fail(socket, 'Sign in again to use the terminal.')

    const open = openByUser.get(user.id) ?? 0
    if (open >= MAX_TERMINALS_PER_USER) return fail(socket, `You can have up to ${MAX_TERMINALS_PER_USER} terminals open.`)
    userId = user.id
    openByUser.set(user.id, open + 1)

    try {
      const task = await prisma.task.findFirst({ where: { id: taskId, userId: user.id }, include: { sandbox: true } })
      if (!task) return fail(socket, 'Task not found.')
      if (!task.sandbox) return fail(socket, 'This task has no sandbox yet. Send a message to start one.')
      const sandbox = task.sandbox

      // Wakes it if paused and gets its daemon connected, before the shell opens.
      await withSandboxAwake(user.id, sandbox.id, 60_000, () => ensureDaemon(user.id, sandbox.id))
      touch = await sandboxToucher(user.id, sandbox.id)
      if (socket.readyState !== socket.OPEN) return

      sandboxId = sandbox.id
      // Listening before opening, so the shell's first output isn't missed.
      unfollow = followDaemon(sandbox.id, {
        onEvent: (event, data) => {
          if (event === 'terminal.data') {
            const parsed = dataEvent.safeParse(data)
            if (parsed.success && parsed.data.id === id && socket.readyState === socket.OPEN) {
              socket.send(Buffer.from(parsed.data.data, 'base64'), { binary: true })
            }
          } else if (event === 'terminal.exit') {
            const parsed = exitEvent.safeParse(data)
            if (parsed.success && parsed.data.id === id) {
              opened = false
              send(socket, { type: 'exit', code: parsed.data.code })
              socket.close(1000, 'exited')
            }
          }
        },
        onDisconnect: () => {
          opened = false
          fail(socket, 'The sandbox disconnected. Open a new terminal.')
        },
      })
      await callDaemon(sandbox.id, 'terminal.open', { id, cols, rows, cwd: sandbox.repoPath ?? undefined })
      opened = true
      // The socket may have closed while the shell was starting.
      if (socket.readyState !== socket.OPEN) return close()
      send(socket, { type: 'ready' })
    } catch (error) {
      if (!(error instanceof HttpError)) console.error('[terminal]', taskId, error)
      fail(socket, errorMessage(error))
    }
  }

  const close = () => {
    unfollow?.()
    unfollow = null
    if (opened && sandboxId) void callDaemon(sandboxId, 'terminal.close', { id }).catch(() => {})
    opened = false
  }

  socket.on('message', (raw: RawData, isBinary) => {
    if (isBinary) return
    let parsed
    try {
      parsed = clientMessage.safeParse(JSON.parse(raw.toString()))
    } catch {
      return
    }
    if (!parsed.success) return
    const message = parsed.data

    if (message.type === 'auth') {
      if (!starting) void start(message.token, message.cols, message.rows)
      return
    }
    if (!opened || !sandboxId) return
    if (message.type === 'input') {
      notifyDaemon(sandboxId, 'terminal.input', { id, data: message.data })
      touch?.()
    } else notifyDaemon(sandboxId, 'terminal.resize', { id, cols: message.cols, rows: message.rows })
  })

  socket.on('close', () => {
    clearTimeout(authTimer)
    close()
    if (userId) {
      const open = (openByUser.get(userId) ?? 1) - 1
      if (open > 0) openByUser.set(userId, open)
      else openByUser.delete(userId)
    }
  })
  socket.on('error', () => socket.terminate())
}

/**
 * Terminal WebSockets. `handleUpgrade` takes the HTTP upgrades for terminal
 * paths and returns false for anything else, so other WebSocket routes can
 * share the server.
 */
export const createTerminalServer = () => {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES })

  const handleUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const match = PATH.exec(req.url?.split('?')[0] ?? '')
    if (!match) return false
    // Cross-site WebSocket hijacking: only our own web origins may connect.
    if (!req.headers.origin || !env.WEB_ORIGINS.includes(req.headers.origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
      socket.destroy()
      return true
    }
    wss.handleUpgrade(req, socket, head, (ws) => handleConnection(ws, match[1]!))
    return true
  }

  return { wss, handleUpgrade }
}
