import { lstat, mkdir, opendir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { FsEntry } from '@lunal/shared'
import * as p from './params.ts'
import { MethodError, type Rpc } from './rpc.ts'

/*
 * Files on the sandbox's disk. Core decides which paths a user may reach;
 * these just do the work, as the sandbox's user.
 */

const MAX_ENTRIES = 5000
const MAX_READ_BYTES = 12 * 1024 * 1024
const MAX_WRITE_BYTES = 12 * 1024 * 1024

const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code

const typeOf = (entry: { isDirectory(): boolean; isFile(): boolean; isSymbolicLink(): boolean }): FsEntry['type'] =>
  entry.isDirectory() ? 'dir' : entry.isSymbolicLink() ? 'symlink' : entry.isFile() ? 'file' : 'other'

export const registerFiles = (rpc: Rpc) => {
  rpc.on('fs.list', async (raw) => {
    const params = p.object(raw)
    const path = p.path(params)
    const limit = p.int(params, 'limit', 1, MAX_ENTRIES)

    let dir
    try {
      dir = await opendir(path)
    } catch (error) {
      if (code(error) === 'ENOENT') throw new MethodError('not_found', 'That folder doesn’t exist.')
      if (code(error) === 'ENOTDIR') throw new MethodError('not_a_dir', 'That’s not a folder.')
      throw error
    }
    const entries: FsEntry[] = []
    let truncated = false
    for await (const entry of dir) {
      if (entries.length >= limit) {
        truncated = true
        break
      }
      const type = typeOf(entry)
      // Sizes only matter for files; a vanished entry is skipped.
      const size =
        type === 'file'
          ? await lstat(join(path, entry.name)).then(
              (s) => s.size,
              () => -1,
            )
          : 0
      if (size >= 0) entries.push({ name: entry.name, type, size })
    }
    if (truncated) await dir.close().catch(() => {})
    return { entries, truncated }
  })

  rpc.on('fs.read', async (raw) => {
    const params = p.object(raw)
    const path = p.path(params)
    const maxBytes = p.int(params, 'maxBytes', 0, MAX_READ_BYTES)

    let info
    try {
      // Follows symlinks: the file a link points to is what you open.
      info = await stat(path)
    } catch (error) {
      if (code(error) === 'ENOENT' || code(error) === 'ENOTDIR') return { type: 'missing' as const }
      throw error
    }
    if (info.isDirectory()) return { type: 'dir' as const }
    if (!info.isFile()) return { type: 'other' as const }
    if (info.size > maxBytes) return { type: 'file' as const, size: info.size, tooLarge: true as const, base64: null }
    const bytes = await readFile(path)
    return { type: 'file' as const, size: bytes.length, tooLarge: false as const, base64: bytes.toString('base64') }
  })

  rpc.on('fs.write', async (raw) => {
    const params = p.object(raw)
    const path = p.path(params)
    const bytes = Buffer.from(p.string(params, 'base64', Math.ceil(MAX_WRITE_BYTES / 3) * 4), 'base64')
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, bytes)
    return { size: bytes.length }
  })
}
