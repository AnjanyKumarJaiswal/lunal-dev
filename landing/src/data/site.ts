// The page's words and links. Most copy edits happen here.

export const tagline = 'An open-source platform to run your coding agents in the cloud on your own subscriptions.'

export const repo = 'rinkitadhana/lunal'
export const github = `https://github.com/${repo}`
export const discord = 'https://discord.gg/3jJSy3HWX9'
// Where "Try on Web" goes. The GitHub repo until the app has a public URL.
export const tryUrl = github

// The landing page's own path, until it moves to /. Section links include it,
// so they also work from other pages (the changelog).
export const home = '/landing'
export const changelog = `${home}/changelog`

export const nav = [
  { label: 'Agents', href: `${home}#agents` },
  { label: 'Features', href: `${home}#features` },
  { label: 'How it works', href: `${home}#how` },
  { label: 'Changelog', href: changelog },
  { label: 'Community', href: `${home}#community` },
]
