import { Router } from 'express'
import { verifyDaemonToken } from '../lib/crypto.js'
import { prisma } from '../lib/prisma.js'
import { getObject, presignGet, r2Enabled } from '../lib/r2.js'

/*
 * The daemon's binaries, for sandboxes to install or update it at start.
 * CI (.github/workflows/sandbox-image.yml) compiles one per architecture and
 * puts them in R2 with a manifest of their hashes; the start script compares
 * the binary it has with the manifest and, when they differ, asks here for a
 * link to download it from. That's how a sandbox from any image, template or old snapshot gets
 * today's daemon. Without R2, or before CI has run, sandboxes use the binary
 * baked into their image, as before.
 */

/** The -musl ones are for Alpine images, where the glibc builds can't start. darwin and windows: Macs and Windows machines (Instabox). */
export const DAEMON_TARGETS = ['linux-x64', 'linux-arm64', 'linux-x64-musl', 'linux-arm64-musl', 'darwin-arm64', 'darwin-x64', 'windows-x64'] as const
export type DaemonTarget = (typeof DAEMON_TARGETS)[number]

const PREFIX = 'daemon'
const MANIFEST_KEY = `${PREFIX}/manifest.json`
const binaryKey = (target: DaemonTarget) => `${PREFIX}/lunal-daemon-${target}`
const CACHE_MS = 5 * 60_000

/** What CI published: the commit it was built from and each binary's SHA-256. */
export interface DaemonManifest {
  build: string
  sha256: Partial<Record<DaemonTarget, string>>
}

let cached: { manifest: DaemonManifest | null; at: number } | null = null

/** The published manifest, or null when there's none (no R2, nothing published yet). */
export const daemonManifest = async (): Promise<DaemonManifest | null> => {
  if (!r2Enabled) return null
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.manifest
  let manifest: DaemonManifest | null = null
  try {
    const response = await getObject(MANIFEST_KEY)
    const body = response ? ((await response.json()) as Partial<DaemonManifest>) : null
    if (body && typeof body.build === 'string' && body.sha256 && typeof body.sha256 === 'object') {
      manifest = { build: body.build, sha256: body.sha256 }
    }
  } catch (error) {
    console.warn('[daemon] manifest unreadable', error instanceof Error ? error.message : error)
    // Keep the last good one rather than dropping back to baked binaries.
    if (cached) return cached.manifest
  }
  cached = { manifest, at: Date.now() }
  return manifest
}

/** How long a download link works: enough to start the download. */
const LINK_SECONDS = 300

/**
 * GET /daemon/binary/:target, for a sandbox's own daemon token: a short-lived
 * link to the binary in R2, as plain text. The sandbox downloads it from R2
 * directly, so 100 MB binaries don't pass through this server.
 */
export const daemonBinaryRouter = Router()

daemonBinaryRouter.get('/binary/:target', async (req, res, next) => {
  try {
    const token = req.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
    const sandbox = await verifyDaemonToken(token, (id) =>
      prisma.sandbox.findUnique({ where: { id }, select: { status: true, tokenVersion: true } }),
    )
    if (!sandbox || sandbox.status === 'TERMINATED' || sandbox.status === 'ERROR') {
      res.status(401).json({ error: { code: 'unauthorized', message: 'Not a sandbox token.' } })
      return
    }
    const target = req.params.target as DaemonTarget
    const manifest = await daemonManifest()
    if (!DAEMON_TARGETS.includes(target) || !manifest?.sha256[target]) {
      res.status(404).json({ error: { code: 'not_found', message: 'No daemon published for that platform.' } })
      return
    }
    res.type('text/plain').send(await presignGet(binaryKey(target), LINK_SECONDS))
  } catch (error) {
    next(error)
  }
})
