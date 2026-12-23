import { posix } from 'node:path'
import { z } from 'zod'
import { badRequest, conflict, HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { taskSandbox } from './task-service.js'
import { callSandbox } from './daemon-service.js'
import { sandboxRepos } from './repo-service.js'

/*
 * Browses the repo clone inside a task's sandbox: the repo, or with several,
 * the folder holding them (one folder per repo). Paths in and out are
 * relative to that root; anything that would escape it is clamped back in.
 *
 * Replies come from the sandbox's daemon, which runs next to code we don't
 * control: they're checked like any other untrusted input.
 */

const MAX_ENTRIES = 2000
export const MAX_FILE_BYTES = 1024 * 1024
/** Images, PDFs, media and downloads are sent as base64, so keep them modest. */
const MAX_BINARY_BYTES = 10 * 1024 * 1024
const BINARY_SNIFF_BYTES = 8000

export interface FileEntry {
  name: string
  /** Relative to the repo root. */
  path: string
  type: 'dir' | 'file' | 'symlink'
  size: number
}

const listing = z.object({
  entries: z.array(
    z.object({ name: z.string().min(1).max(1024), type: z.enum(['dir', 'file', 'symlink', 'other']), size: z.number().int().min(0) }),
  ),
  truncated: z.boolean(),
})

const fileRead = z.discriminatedUnion('type', [
  z.object({ type: z.literal('file'), size: z.number().int().min(0), tooLarge: z.boolean(), base64: z.string().nullable() }),
  z.object({ type: z.enum(['dir', 'other', 'missing']) }),
])

const untrusted = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const parsed = schema.safeParse(value)
  if (!parsed.success) throw new HttpError(502, 'daemon_bad_reply', 'The sandbox sent an unexpected reply.')
  return parsed.data
}

/** Normalizes a client path to a clean root-relative one ("" = root). `..` can't climb above the root. */
export const cleanPath = (input: string | undefined) => posix.normalize(`/${input ?? ''}`).replace(/^\/+|\/+$/g, '')

export const repoOf = async (userId: string, taskId: string, options: { forWrite?: boolean } = {}) => {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId }, include: { sandbox: true } })
  if (!task) throw new HttpError(404, 'not_found', 'Task not found.')
  // Setup is still checking out the repo.
  if (options.forWrite && task.status === 'RUNNING') throw conflict('task_running', 'Wait for the task to finish before saving.')
  // Saved and removed while idle: brought back, work and all.
  const sandbox =
    task.sandbox && task.sandbox.status !== 'TERMINATED' && task.sandbox.status !== 'ERROR'
      ? task.sandbox
      : await taskSandbox(userId, taskId)
  if (!sandbox.repoPath) throw conflict('no_files', 'The repo isn’t cloned yet.')
  // Each repo's folder relative to the root ("" when the root is the repo).
  const repos = sandboxRepos(sandbox).map((repo) => posix.relative(sandbox.repoPath!, repo.path))
  return { sandboxId: sandbox.id, root: sandbox.repoPath, repos }
}

export const absolute = (root: string, path: string) => (path ? `${root}/${path}` : root)

/** Single-quotes a string for POSIX shells. */
const quote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`

/** Every path git reports as changed, relative to the root. */
const gitChanges = async (userId: string, sandboxId: string, root: string, repos: string[]) => {
  const script = repos
    .flatMap((folder) => [
      'echo "__REPO__"',
      `git -C ${quote(absolute(root, folder))} status --porcelain=v1 -uall --no-renames 2>/dev/null | head -n ${MAX_ENTRIES}`,
    ])
    .join('\n')
  const result = await callSandbox(userId, sandboxId, 'exec', { command: script, timeoutMs: 30_000 })
  // Porcelain v1: "XY path", X the staged change and Y the unstaged one. Quoted paths (unusual characters) are skipped.
  return result.stdout
    .split('__REPO__\n')
    .slice(1)
    .flatMap((section, i) =>
      section
        .split('\n')
        .filter((line) => line.length > 3 && !line.slice(3).startsWith('"'))
        .map((line) => ({ status: line.slice(0, 2), path: repos[i] ? `${repos[i]}/${line.slice(3)}` : line.slice(3) })),
    )
}

/** One directory level, directories first. The root listing also carries git's changed paths. */
export const listFiles = async (userId: string, taskId: string, input: { path?: string }) => {
  const { sandboxId, root, repos } = await repoOf(userId, taskId)
  const dir = cleanPath(input.path)

  // Change markers come from the root listing; subfolders skip git and open faster.
  const [listed, changed] = await Promise.all([
    callSandbox(userId, sandboxId, 'fs.list', { path: absolute(root, dir), limit: MAX_ENTRIES }).then((value) => untrusted(listing, value)),
    dir ? Promise.resolve([]) : gitChanges(userId, sandboxId, root, repos),
  ])

  const entries: FileEntry[] = listed.entries
    .filter((entry) => entry.name !== '.git' && !entry.name.includes('/'))
    .map((entry) => ({
      name: entry.name,
      path: dir ? `${dir}/${entry.name}` : entry.name,
      type: entry.type === 'other' ? 'file' : entry.type,
      size: entry.size,
    }))
  entries.sort((a, b) => ((a.type === 'dir') === (b.type === 'dir') ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1))
  return { path: dir, entries, truncated: listed.truncated, changed }
}

const MEDIA_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
}

export type FileKind = 'text' | 'image' | 'pdf' | 'video' | 'audio' | 'binary'

const kindOf = (mime: string | undefined): FileKind | undefined => {
  if (!mime) return undefined
  if (mime === 'application/pdf') return 'pdf'
  return mime.split('/')[0] as 'image' | 'video' | 'audio'
}

/**
 * A file for the viewer. Text comes back as `content`; images, PDFs, media
 * and other binaries as `base64` (SVG as both, so it can be previewed or read).
 */
export const readFile = async (userId: string, taskId: string, input: { path: string }) => {
  const { sandboxId, root } = await repoOf(userId, taskId)
  const path = cleanPath(input.path)
  if (!path) throw badRequest('invalid_path', 'Pick a file.')

  const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase()
  const mime = path.includes('.') ? MEDIA_TYPES[extension] : undefined
  const mediaKind = kindOf(mime)
  const limit = mediaKind && extension !== 'svg' ? MAX_BINARY_BYTES : MAX_FILE_BYTES

  const read = untrusted(fileRead, await callSandbox(userId, sandboxId, 'fs.read', { path: absolute(root, path), maxBytes: limit }))
  if (read.type === 'missing') throw new HttpError(404, 'not_found', 'That file doesn’t exist.')
  if (read.type !== 'file') throw badRequest('not_a_file', 'That’s not a file.')

  const base = { path, size: read.size, mime: mime ?? null, content: null as string | null, base64: null as string | null }
  if (read.tooLarge || read.base64 === null) {
    // Too big to show; small enough binaries can still be downloaded.
    return { ...base, kind: mediaKind ?? ('text' as FileKind), tooLarge: true }
  }

  const buffer = Buffer.from(read.base64, 'base64')
  if (mediaKind) {
    return {
      ...base,
      kind: mediaKind,
      tooLarge: false,
      base64: read.base64,
      content: extension === 'svg' ? buffer.toString('utf8') : null,
    }
  }
  if (buffer.subarray(0, BINARY_SNIFF_BYTES).includes(0)) {
    return { ...base, kind: 'binary' as FileKind, tooLarge: false, base64: read.base64 }
  }
  return { ...base, kind: 'text' as FileKind, tooLarge: false, content: buffer.toString('utf8') }
}

/** Saves a text file the user edited. Creates parent folders if needed. */
export const writeFile = async (userId: string, taskId: string, input: { path: string; content: string }) => {
  const { sandboxId, root } = await repoOf(userId, taskId, { forWrite: true })
  const path = cleanPath(input.path)
  if (!path) throw badRequest('invalid_path', 'Pick a file.')
  const content = Buffer.from(input.content, 'utf8')
  if (content.length > MAX_FILE_BYTES) throw badRequest('file_too_large', 'Files over 1 MB can’t be edited here.')

  await callSandbox(userId, sandboxId, 'fs.write', { path: absolute(root, path), base64: content.toString('base64') })
  return { path, size: content.length }
}

/*
 * The explorer's own changes: new files and folders, renames, deletes. A
 * small shell script each, with paths passed as environment variables
 * (never in the script), so names can hold any character.
 */

/** A name the explorer can create: one path inside the root, not the root or a repo's own folder. */
const editablePath = (input: string, repos: string[], label: string) => {
  const path = cleanPath(input)
  if (!path) throw badRequest('invalid_path', `Pick a ${label}.`)
  if (repos.includes(path)) throw badRequest('repo_folder', 'A repo’s own folder can’t be changed here.')
  if (path.split('/').includes('.git')) throw badRequest('invalid_path', 'Files inside .git can’t be changed here.')
  return path
}

const runFs = async (userId: string, sandboxId: string, command: string, env: Record<string, string>) => {
  const result = await callSandbox(userId, sandboxId, 'exec', { command, env, timeoutMs: 30_000 }, { timeoutMs: 40_000 })
  if (result.exitCode === 3) throw conflict('exists', 'Something with that name is already there.')
  if (result.exitCode !== 0)
    throw new HttpError(422, 'fs_failed', (result.stderr || result.stdout).trim().slice(-400) || 'That didn’t work.')
}

/** A new empty file or folder (and any folders above it). */
export const createEntry = async (userId: string, taskId: string, input: { path: string; kind: 'file' | 'dir' }) => {
  const { sandboxId, root, repos } = await repoOf(userId, taskId, { forWrite: true })
  const path = editablePath(input.path, repos, input.kind === 'dir' ? 'folder name' : 'file name')
  await runFs(
    userId,
    sandboxId,
    `set -e
[ -e "$TARGET" ] || [ -L "$TARGET" ] && exit 3
mkdir -p -- "$(dirname -- "$TARGET")"
if [ "$KIND" = dir ]; then mkdir -- "$TARGET"; else : > "$TARGET"; fi`,
    { TARGET: absolute(root, path), KIND: input.kind },
  )
  return { path }
}

/** Renames or moves a file or folder; never over something already there. */
export const renameEntry = async (userId: string, taskId: string, input: { from: string; to: string }) => {
  const { sandboxId, root, repos } = await repoOf(userId, taskId, { forWrite: true })
  const from = editablePath(input.from, repos, 'file')
  const to = editablePath(input.to, repos, 'new name')
  if (from === to) return { path: to }
  if (to.startsWith(`${from}/`)) throw badRequest('invalid_path', 'A folder can’t go inside itself.')
  await runFs(
    userId,
    sandboxId,
    `set -e
[ -e "$FROM" ] || [ -L "$FROM" ] || { echo "It's no longer there." >&2; exit 1; }
[ -e "$TO" ] || [ -L "$TO" ] && exit 3
mkdir -p -- "$(dirname -- "$TO")"
mv -- "$FROM" "$TO"`,
    { FROM: absolute(root, from), TO: absolute(root, to) },
  )
  return { path: to }
}

/** Deletes files and folders (folders with everything in them). */
export const deleteEntries = async (userId: string, taskId: string, input: { paths: string[] }) => {
  const { sandboxId, root, repos } = await repoOf(userId, taskId, { forWrite: true })
  const paths = [...new Set(input.paths.map((path) => editablePath(path, repos, 'file')))]
  const env = Object.fromEntries(paths.map((path, index) => [`TARGET_${index}`, absolute(root, path)]))
  await runFs(userId, sandboxId, `set -e\n${paths.map((_, index) => `rm -rf -- "$TARGET_${index}"`).join('\n')}`, env)
  return { paths }
}
