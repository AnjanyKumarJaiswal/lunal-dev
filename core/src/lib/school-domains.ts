import { readFileSync } from 'node:fs'

/*
 * Which email domains belong to schools, from core/assets/school-domains.txt
 * (JetBrains' swot). Read on first use: most requests never need it.
 */

interface Lists {
  schools: Map<string, string>
  suffixes: Set<string>
  blocked: Set<string>
}

let lists: Lists | null = null
const load = (): Lists => {
  if (lists) return lists
  const schools = new Map<string, string>()
  const suffixes = new Set<string>()
  const blocked = new Set<string>()
  for (const line of readFileSync(new URL('../../assets/school-domains.txt', import.meta.url), 'utf8').split('\n')) {
    if (!line || line.startsWith('#')) continue
    if (line.startsWith('+')) suffixes.add(line.slice(1))
    else if (line.startsWith('-')) blocked.add(line.slice(1))
    else {
      const [domain, name] = line.split('\t')
      schools.set(domain!, name ?? '')
    }
  }
  return (lists = { schools, suffixes, blocked })
}

/**
 * The school an email address belongs to, or null when its domain isn't a
 * known school's. A department's address (cs.ox.ac.uk) counts as its school's.
 */
export const schoolOf = (email: string): { domain: string; name: string } | null => {
  const domain = email.trim().toLowerCase().split('@')[1]
  if (!domain) return null
  const { schools, suffixes, blocked } = load()
  const labels = domain.split('.')
  // The domain itself, then each of its parents: cs.ox.ac.uk, ox.ac.uk, ac.uk, uk.
  const parents = labels.map((_, i) => labels.slice(i).join('.'))
  if (parents.some((parent) => blocked.has(parent))) return null
  const known = parents.find((parent) => schools.has(parent))
  if (known) return { domain, name: schools.get(known) || known }
  // Under a suffix only schools get (.edu), though not the bare suffix.
  return parents.slice(1).some((parent) => suffixes.has(parent)) ? { domain, name: domain } : null
}
