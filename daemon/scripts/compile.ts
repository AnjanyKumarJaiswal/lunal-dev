/**
 * Compiles the daemon into one binary: `bun scripts/compile.ts [bun-linux-x64 | bun-linux-arm64 |
 * bun-linux-x64-musl | bun-linux-arm64-musl]` (no target: this machine's). The musl ones are for
 * Alpine images (Blaxel's base image), where a glibc binary can't even start.
 *
 * The Copilot SDK imports koffi, a native library it only needs to run
 * Copilot's runtime in-process, which the daemon never does (it runs the CLI).
 * A native library can't go into the binary, so koffi becomes a stub that
 * fails only if something actually uses it.
 */
const target = process.argv[2] as `bun-${string}` | undefined
const outfile = target ? `dist/lunal-daemon-${target.replace(/^bun-/, '')}` : 'dist/lunal-daemon'

const STUB = `
const unavailable = () => { throw new Error('Copilot’s in-process runtime isn’t available in Lunal’s sandbox.') }
export default new Proxy({}, { get: unavailable })
`

const result = await Bun.build({
  entrypoints: ['src/main.ts'],
  compile: target ? { target, outfile } : { outfile },
  minify: true,
  sourcemap: 'linked',
  plugins: [
    {
      name: 'stub-koffi',
      setup(build) {
        build.onResolve({ filter: /^koffi$/ }, () => ({ path: 'koffi', namespace: 'stub' }))
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: STUB, loader: 'js' }))
      },
    },
  ],
})

if (!result.success) {
  for (const log of result.logs) console.error(log)
  process.exit(1)
}
console.log(`Compiled ${outfile}`)
