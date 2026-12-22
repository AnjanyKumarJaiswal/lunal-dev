import { BRIDGE_ARG, runBridge } from './bridge.ts'

/*
 * One program, two jobs: the daemon, or, started by an agent as
 * `lunal-daemon mcp`, the bridge to the tools the daemon runs for it. The
 * daemon loads only when it's the one.
 */
if (process.argv[2] === BRIDGE_ARG) runBridge()
else await import('./daemon.ts')
