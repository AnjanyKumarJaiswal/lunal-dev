import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defaultBuildLogger, Template } from 'e2b'

/*
 * Builds the E2B template task sandboxes start from, out of the shared sandbox
 * image (sandbox-image/Dockerfile): the daemon and the toolchains
 * preinstalled, so a sandbox is ready in seconds. Compiles the daemon first,
 * so the template always has the one in this checkout (needs Bun). Then makes it public, so
 * sandboxes on users' own E2B accounts can start from it.
 *
 *   E2B_API_KEY=e2b_… pnpm --filter core template:e2b
 *
 * One template per machine size (an E2B template fixes CPU and memory), named
 * <name>-<size>. Then set E2B_SIZE_TEMPLATES to the line it prints.
 * E2B_TEMPLATE_NAME builds under another name, to try a change without
 * touching the live templates; E2B_SIZES builds only some sizes. Rebuild when
 * the Dockerfile or the daemon changes.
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

/**
 * Our sizes (4 GB of memory per CPU), one template each: an E2B template
 * fixes CPU and memory. E2B_SIZES picks some (`small,medium`); a size the
 * team's plan can't build is skipped and left out.
 */
const SIZES = { xsmall: [1, 4], small: [2, 8], medium: [4, 16], large: [8, 32], xlarge: [16, 64] } as const
const wanted = (process.env.E2B_SIZES?.split(',').map((size) => size.trim()) ?? Object.keys(SIZES)) as (keyof typeof SIZES)[]

const built: string[] = []
for (const size of wanted) {
  const spec = SIZES[size]
  if (!spec) {
    console.warn(`Unknown size "${size}": skipped.`)
    continue
  }
  const [cpuCount, memoryGB] = spec
  console.log(`\n— ${size}: ${cpuCount} vCPU, ${memoryGB} GB`)
  try {
    const build = await Template.build(template, `${NAME}-${size}`, { apiKey, cpuCount, memoryMB: memoryGB * 1024, onBuildLogs: defaultBuildLogger() })
    built.push(`${size}=${await publish(build.templateId)}`)
  } catch (error) {
    console.warn(`${size} wasn't built: ${error instanceof Error ? error.message : String(error)}`)
  }
}

if (!built.length) {
  console.error('\nNo template was built.')
  process.exit(1)
}
console.log(`\nBuilt and published ${built.length} template(s). Set:\n\n  E2B_SIZE_TEMPLATES=${built.join(',')}\n`)
