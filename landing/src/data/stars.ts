// The repo's star count as of the build, so it shows on first paint. Null when
// GitHub doesn't answer in time; StarButton's script fills it in on the page.
// It lives in a module so it's fetched once per build or dev server, not on
// every page render (anonymous GitHub requests are limited to 60 an hour).
import { repo } from './site'

export const starCount: number | null = await fetch(`https://api.github.com/repos/${repo}`, {
  headers: { accept: 'application/vnd.github+json' },
  signal: AbortSignal.timeout(3000),
})
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => (typeof data?.stargazers_count === 'number' ? data.stargazers_count : null))
  .catch(() => null)
