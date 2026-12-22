import { connect } from 'node:net'

/*
 * The bridge an agent starts to reach Lunal's tools: `lunal-daemon mcp`. It
 * passes lines between the agent (stdin and stdout) and the daemon, which runs
 * the tools (agents/tool-bridge.ts). Nothing else is loaded for it.
 */

export const BRIDGE_ARG = 'mcp'
export const SOCKET_VAR = 'LUNAL_TOOLS_SOCKET'
export const KEY_VAR = 'LUNAL_TOOLS_KEY'

/** Runs until either side ends. */
export const runBridge = () => {
  const path = process.env[SOCKET_VAR]
  const key = process.env[KEY_VAR]
  if (!path || !key) {
    console.error('This is started by the agents Lunal runs, to reach its tools.')
    process.exit(2)
  }
  const socket = connect(path)
  socket.write(`${key}\n`)
  process.stdin.pipe(socket)
  socket.pipe(process.stdout)
  socket.on('error', (error) => {
    console.error(`Couldn’t reach Lunal: ${error.message}`)
    process.exit(1)
  })
  socket.on('close', () => process.exit(0))
}
