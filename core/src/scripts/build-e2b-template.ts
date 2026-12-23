import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defaultBuildLogger, Template } from 'e2b'
import { E2B_TEMPLATE_SIZE } from '../sandbox/providers/e2b-template.js'

/*
 * Builds the E2B template task sandboxes start from, out of the shared sandbox
 * image (sandbox-image/Dockerfile): the daemon and the toolchains
 * preinstalled, so a sandbox is ready in seconds. Compiles the daemon first,
 * so the template always has the one in this checkout (needs Bun). Then makes it public, so
 * sandboxes on users' own E2B accounts can start from it.
 *
 *   E2B_API_KEY=e2b_… pnpm --filter core template:e2b
 *
 * One resizable template (src/sandbox/providers/e2b-template.ts): each sandbox
 * sizes it at create. Then set E2B_DESKTOP_TEMPLATE to the name it prints.
 * E2B_TEMPLATE_NAME builds under another name, to try a change without
 * touching the live template. Rebuild when the Dockerfile or the daemon changes.
 */

const NAME = process.env.E2B_TEMPLATE_NAME || 'lunal-desktop'
const DOCKERFILE = fileURLToPath(new URL('../../sandbox-image/Dockerfile', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

const apiKey = process.env.E2B_API_KEY
if (!apiKey) {
  console.error('Set E2B_API_KEY to a key of the E2B account that will own the template.')
  process.exit(1)
}

// E2B sandboxes are x86-64.
execFileSync('pnpm', ['--filter', 'daemon', 'compile:linux-x64'], { cwd: REPO_ROOT, stdio: 'inherit' })

const template = Template({ fileContextPath: REPO_ROOT }).fromDockerfile(readFileSync(DOCKERFILE, 'utf8'))
const api = `https://api.${process.env.E2B_DOMAIN || 'e2b.app'}`

/** Makes a built template public, so other E2B teams (users' own accounts) can start from it. Returns its public name. */
const publish = async (templateId: string) => {
  // The SDK doesn't expose this yet: the API's template update.
  const response = await fetch(`${api}/v2/templates/${templateId}`, {
    method: 'PATCH',
    headers: { 'X-API-Key': apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({ public: true }),
  })
  if (!response.ok) throw new Error(`Built ${templateId}, but couldn't make it public: ${response.status} ${await response.text()}`)
  const { names } = (await response.json()) as { names: string[] }
  return names[0] ?? templateId
}

// One resizable template: each sandbox picks its CPU and memory at create, up to the maximums.
const size = E2B_TEMPLATE_SIZE
let resizable = true
const build = await Template.build(template, NAME, { apiKey, ...size, onBuildLogs: defaultBuildLogger() }).catch((error: unknown) => {
  if (!(error instanceof Error) || !/resizable/i.test(error.message)) throw error
  // Teams without resizable templates: a fixed one at the default size, and every sandbox gets that.
  resizable = false
  console.warn('\nThis E2B team can’t build resizable templates: building a fixed one. Every sandbox gets its default size.\n')
  return Template.build(template, NAME, { apiKey, cpuCount: size.cpuCount, memoryMB: size.memoryMB, onBuildLogs: defaultBuildLogger() })
})
const name = await publish(build.templateId)
console.log(
  `\nBuilt and published ${build.templateId}. Set:\n\n  E2B_DESKTOP_TEMPLATE=${name}\n  E2B_TEMPLATE_RESIZABLE=${resizable ? 1 : 0}\n`,
)
