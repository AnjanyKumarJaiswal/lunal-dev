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
export const pricing = `${home}/pricing`
// The core API. The pricing page reads the live Self-host price from it.
export const api = 'https://api.lunal.cloud/api'

// The Self-host price the page is built with, in cents: the charged price
// (Polar's) and the crossed-out one (the database's selfhost.originalCents).
// The page swaps in the live pair from the API when it answers.
export const selfHostPrice = { amount: 499, currency: 'usd', original: 4999 }

// What the Self-host plan gives: the same list as the app's plan dialog
// (web/src/components/billing/PlanDialog.tsx, SELF_HOST_PERKS). Keep them in step.
export const selfHostPerks = [
  'Unlimited tasks',
  'Connect any coding agent',
  'Connect any sandbox provider',
  'Terminal, previews, computer use, etc.',
  'Work saved and restored',
  'Early access to new features',
  'Free lifetime updates',
  'Pay once',
  'Priority support',
]

export const nav = [
  { label: 'Agents', href: `${home}#agents` },
  { label: 'Features', href: `${home}#features` },
  { label: 'How it works', href: `${home}#how` },
  { label: 'Pricing', href: pricing },
  { label: 'Changelog', href: changelog },
  { label: 'Community', href: `${home}#community` },
]
