import { randomUUID } from 'node:crypto'
import { existsSync, rmSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { createServer, type Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AccessMode } from '@lunal/shared'
import { BRIDGE_ARG, KEY_VAR, SOCKET_VAR } from '../bridge.ts'
import { log } from '../log.ts'
import { lunalServer } from './lunal-tools.ts'

/*
 * How agents in their own process reach Lunal's tools (lunal-tools.ts), which
 * run in the daemon. MCP over stdio is what they all take: the agent starts
 * `lunal-daemon mcp` (bridge.ts), which only passes lines between it and the
 * daemon, over a local socket. The key it starts with says which conversation it's for, so
 * a tool knows that conversation's access. No port is opened.
 */

/** Conversations by key: each one's access now. */
const conversations = new Map<string, () => AccessMode>()

type Message = Parameters<NonNullable<Transport['onmessage']>>[0]
type Transport = Parameters<ReturnType<typeof lunalServer>['instance']['connect']>[0]

/** One bridge's connection: its key on the first line, then MCP messages, one a line. */
const onConnection = (socket: Socket) => {
  let access: (() => AccessMode) | null = null
  let buffer = ''
  const transport: Transport = {
    start: async () => {},
    send: async (message) => void socket.write(`${JSON.stringify(message)}\n`),
    close: async () => void socket.destroy(),
  }
  socket.setEncoding('utf8')
  // A bridge going away mid-write isn't news.
  socket.on('error', () => {})
  socket.on('close', () => transport.onclose?.())
  socket.on('data', (chunk: string) => {
    buffer += chunk
    let newline: number
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline)
      buffer = buffer.slice(newline + 1)
      if (!access) {
        access = conversations.get(line) ?? null
        if (!access) return void socket.destroy()
        // Connecting sets the handlers at once, so the lines after this one have somewhere to go.
        void lunalServer(access).instance.connect(transport)
        continue
      }
      let message: Message
      try {
        message = JSON.parse(line) as Message
      } catch {
        continue
      }
      transport.onmessage?.(message)
    }
  })
}

let listening: Promise<string> | null = null

const listen = async () => {
  // A folder of its own, which only this user can open.
  const folder = process.platform === 'win32' ? null : await mkdtemp(join(tmpdir(), 'lunal-tools-'))
  const path = folder ? join(folder, 's') : `\\\\.\\pipe\\lunal-tools-${randomUUID()}`
  await new Promise<void>((resolve, reject) => {
    const server = createServer(onConnection)
    server.once('error', reject)
    server.listen(path, resolve)
    server.unref()
  })
  if (folder) process.once('exit', () => rmSync(folder, { recursive: true, force: true }))
  return path
}

/** The socket's path, listening. Again if its file was cleaned away with the rest of /tmp. */
const socketPath = async () => {
  const path = await (listening ??= listen()).catch(() => null)
  if (path && (process.platform === 'win32' || existsSync(path))) return path
  return (listening = listen())
}

/** How to start the bridge: this same program, compiled or run from source. */
const COMMAND = process.execPath
const ARGS = /\$bunfs|~BUN/.test(import.meta.url) ? [BRIDGE_ARG] : [Bun.main, BRIDGE_ARG]

export interface BridgeCommand {
  command: string
  args: string[]
  env: Record<string, string>
}

/** One conversation's way to the tools. */
export class ToolBridge {
  private key = randomUUID()

  constructor(private access: () => AccessMode) {}

  /** What an agent should start as its MCP server, or null when it can't be had: the agent then works without. */
  async command(): Promise<BridgeCommand | null> {
    try {
      const path = await socketPath()
      conversations.set(this.key, this.access)
      return { command: COMMAND, args: ARGS, env: { [SOCKET_VAR]: path, [KEY_VAR]: this.key } }
    } catch (error) {
      log.warn('no tools for the agent', { error: error instanceof Error ? error.message : String(error) })
      return null
    }
  }

  close() {
    conversations.delete(this.key)
  }
}
