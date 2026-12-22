import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/*
 * Agents that run from an SDK installed in the sandbox with npm (Cursor, Pi).
 * Core puts each update in a folder of its own (LUNAL_SDK_ROOT), as a module
 * that's loaded can't be replaced: chats started on it get the new one, those
 * still running keep the one they have.
 */

const loaded = new Map<string, Promise<unknown>>()

export const loadSdk = async <Sdk>(env: Record<string, string | undefined>, path: string, missing: string): Promise<Sdk> => {
  const updated = env.LUNAL_SDK_ROOT && join(env.LUNAL_SDK_ROOT, path)
  let entry = updated && existsSync(updated) ? updated : ''
  if (!entry) {
    const root = (spawnSync('npm', ['root', '-g'], { env, encoding: 'utf8' }).stdout ?? '').trim()
    entry = root && join(root, path)
    if (!entry || !existsSync(entry)) throw new Error(missing)
  }
  let sdk = loaded.get(entry)
  if (!sdk) {
    sdk = import(entry)
    loaded.set(entry, sdk)
    // Tried again next time.
    sdk.catch(() => loaded.delete(entry))
  }
  return (await sdk) as Sdk
}
