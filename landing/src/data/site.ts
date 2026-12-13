// The page's words and links. Most copy edits happen here.

export const tagline = 'An open-source platform to run your coding agents in the cloud on your own subscriptions.'

export const repo = 'rinkitadhana/lunal'
export const github = `https://github.com/${repo}`
export const discord = 'https://discord.gg/3jJSy3HWX9'
// Where "Try on Web" goes. The GitHub repo until the app has a public URL.
export const tryUrl = github

export const nav = [
  { label: 'Agents', href: '#agents' },
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how' },
  { label: 'Community', href: '#community' },
]

// Lucide-style line icons, 24×24.
export const features = [
  {
    title: 'A sandbox per task',
    text: 'Every task starts in a fresh cloud machine with your repo cloned. Agents never touch your laptop, and they keep going when you close it.',
    icon: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  },
  {
    title: 'An editor to step in',
    text: 'Tabs, Go to File and search across the repo, like the editor you already use. Read along, or fix the one line yourself.',
    icon: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  },
  {
    title: 'Real terminals',
    text: 'Shells right in the sandbox. Run the tests yourself, or watch exactly what the agent ran.',
    icon: '<path d="m4 17 6-6-6-6M12 19h8"/>',
  },
  {
    title: 'Review, commit, push',
    text: 'Every change as a diff. Stage, commit and sync from Source Control, with the commit graph beside it.',
    icon: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7M18 10.5c0 4-6 3-10.5 6"/>',
  },
  {
    title: 'Browser previews',
    text: 'Open the dev server in a built-in browser with DevTools, and see the change before you merge it.',
    icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a13 13 0 0 0 0 18 13 13 0 0 0 0-18M3 12h18"/>',
  },
  {
    title: 'A whole desktop',
    text: 'When an agent has to click through an app, watch it on the sandbox’s own desktop.',
    icon: '<rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M2.5 13h19M9 20.5h6"/>',
  },
]

export const steps = [
  {
    title: 'Pick where it runs',
    text: 'Connect a sandbox provider: E2B, Daytona, Modal or Vercel. The machines bill to your own account.',
  },
  {
    title: 'Bring your agent',
    text: 'Sign in with your Claude subscription, or paste an API key for any other agent.',
  },
  {
    title: 'Connect GitHub, start a task',
    text: 'Pick a repo and say what you want. Run as many tasks side by side as you like.',
  },
]
