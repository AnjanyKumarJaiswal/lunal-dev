import { execFile } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

/*
 * Writes core/assets/school-domains.txt, the email domains of schools and
 * universities, from JetBrains' swot (MIT). Run it now and then for new ones.
 *
 *   pnpm --filter core schools:update
 */

const SOURCE = 'https://github.com/JetBrains/swot/archive/refs/heads/master.tar.gz'
const LISTS = new Set(['stoplist.txt', 'abused.txt', 'tlds.txt'])

const dir = await mkdtemp(join(tmpdir(), 'swot-'))
try {
  const res = await fetch(SOURCE, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`swot ${res.status}`)
  const archive = join(dir, 'swot.tgz')
  await writeFile(archive, Buffer.from(await res.arrayBuffer()))
  await promisify(execFile)('tar', ['xzf', archive, '-C', dir, '--strip-components=1'])

  const root = join(dir, 'lib/domains')
  const lines = async (path: string) =>
    (await readFile(path, 'utf8'))
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

  // lib/domains/uk/ac/ox.txt is ox.ac.uk, and holds the school's name.
  const files = (await readdir(root, { recursive: true })).filter((path) => path.endsWith('.txt') && !LISTS.has(path))
  const schools: string[] = []
  for (const path of files) {
    const domain = path.slice(0, -4).split(/[\\/]/).reverse().join('.').toLowerCase()
    const name = ((await lines(join(root, path)))[0] ?? '').replace(/\s+/g, ' ')
    schools.push(`${domain}\t${name}`)
  }
  if (schools.length < 10_000) throw new Error(`only ${schools.length} schools: has swot's layout changed?`)
  const blocked = new Set([...(await lines(join(root, 'stoplist.txt'))), ...(await lines(join(root, 'abused.txt')))])
  const tlds = await lines(join(root, 'tlds.txt'))

  const out = [
    "# Schools' email domains, from https://github.com/JetBrains/swot. Made by src/scripts/school-domains.ts.",
    '# MIT License, Copyright (c) 2013 Lee Reilly. Full text: https://github.com/JetBrains/swot/blob/master/LICENSE.txt',
    '# "domain<TAB>name" is a school, "+suffix" is only given to schools, "-domain" is never accepted.',
    ...tlds.map((tld) => `+${tld.toLowerCase()}`).sort(),
    ...[...blocked].map((domain) => `-${domain.toLowerCase()}`).sort(),
    ...schools.sort(),
  ]
  await writeFile(fileURLToPath(new URL('../../assets/school-domains.txt', import.meta.url)), `${out.join('\n')}\n`)
  console.log(`${schools.length} schools, ${tlds.length} suffixes, ${blocked.size} blocked`)
} finally {
  await rm(dir, { recursive: true, force: true })
}
