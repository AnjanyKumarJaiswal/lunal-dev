import { parseDotenv } from '@/lib/dotenv'

/*
 * An environment's variables as text and back, as web's Raw Editor has them. A
 * place is '' (shared by every repo), "owner/name" (that repo's root .env) or
 * "owner/name#core/.env" (a file at that path in it).
 */
export interface EnvVar {
  key: string
  value: string
  repo: string
}

/** "Shared", "furlo/.env" or "furlo/core/.env". */
export const placeLabel = (place: string) => {
  if (!place) return 'Shared'
  const [repo = '', path = '.env'] = place.split('#')
  return `${repo.split('/')[1] ?? repo}/${path}`
}

/** A value as a .env line keeps it: quoted when it has spaces, a # or a line break, or starts with a quote. */
export const dotenvLine = ({ key, value }: Pick<EnvVar, 'key' | 'value'>) =>
  `${key.trim()}=${/[\s#]|^['"`]/.test(value) ? `"${value.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"` : value}`

const lines = (rows: EnvVar[]) =>
  rows
    .filter((row) => row.key.trim())
    .map(dotenvLine)
    .join('\n')

/** One place's lines, or all of them: shared first, then each file under a `# owner/name/path` line. */
export const toText = (rows: EnvVar[], place: string) => {
  if (place !== 'all') return lines(rows)
  const places = [...new Set(rows.filter((row) => row.key.trim()).map((row) => row.repo))].sort()
  return places
    .map((at) => {
      const [repo = '', path = '.env'] = at.split('#')
      const text = lines(rows.filter((row) => row.repo === at))
      return at ? `# ${repo}/${path}\n${text}` : text
    })
    .join('\n\n')
}

/** Back from text. For all places, a `# owner/name/path` line naming one of the repos starts that file's part. */
export const fromText = (text: string, place: string, repos: string[]): EnvVar[] => {
  if (place !== 'all') return parseDotenv(text).map(([key, value]) => ({ key, value, repo: place }))
  const rows: EnvVar[] = []
  let at = ''
  let chunk: string[] = []
  const flush = () => {
    for (const [key, value] of parseDotenv(chunk.join('\n'))) {
      const same = rows.findIndex((row) => row.key === key && row.repo === at)
      if (same >= 0) rows[same] = { key, value, repo: at }
      else rows.push({ key, value, repo: at })
    }
    chunk = []
  }
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = /^#\s*(\S+)\s*$/.exec(line)?.[1]
    const repo = heading && repos.find((name) => heading.toLowerCase().startsWith(`${name.toLowerCase()}/`))
    if (heading && repo) {
      flush()
      const path = heading.slice(repo.length + 1)
      at = path === '.env' ? repo : `${repo}#${path}`
    } else chunk.push(line)
  }
  flush()
  return rows
}

/** A path inside a repo as typed ("./core/"), cleaned; null when it isn't one. '' is the repo itself. */
export const repoPath = (typed: string): string | null => {
  const path = typed.trim().replace(/^\.\//, '').replace(/\/+$/, '')
  if (path === '' || path === '.') return ''
  const parts = path.split('/')
  return /^[\w./-]+$/.test(path) && parts[0] !== '.git' && !parts.some((part) => !part || part === '.' || part === '..') ? path : null
}
