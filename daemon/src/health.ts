import { arch, cpus, freemem, hostname, loadavg, platform, totalmem } from 'node:os'
import { PROTOCOL_VERSION, type DaemonHealth } from '@lunal/shared'
import { VERSION } from './config.ts'
import type { Rpc } from './rpc.ts'

const startedAt = Date.now()

export const health = (): DaemonHealth => ({
  version: VERSION,
  protocol: PROTOCOL_VERSION,
  pid: process.pid,
  uptimeMs: Date.now() - startedAt,
  platform: platform(),
  arch: arch(),
  hostname: hostname(),
  cpus: cpus().length,
  load: loadavg(),
  memory: { totalBytes: totalmem(), freeBytes: freemem(), daemonRssBytes: process.memoryUsage.rss() },
})

export const registerHealth = (rpc: Rpc) => rpc.on('health', async () => health())
