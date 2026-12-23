import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

// What this build is: the release version, and an id that changes with every build. The app
// compares its own against /version.json, written beside it, to know a newer one is live.
const version = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version
const build = `${version}+${Date.now().toString(36)}`
// The file icons' version: in their URLs, so browsers can keep them for good (public/_headers).
const iconsVersion = (
  JSON.parse(readFileSync(new URL('./node_modules/material-icon-theme/package.json', import.meta.url), 'utf8')) as { version: string }
).version

const versionFile = (): Plugin => ({
  name: 'lunal-version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, build }) })
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), versionFile()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_BUILD__: JSON.stringify(build),
    __ICONS_VERSION__: JSON.stringify(iconsVersion),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 3000,
    // Same-origin API in dev: /api → core (WebSockets too, for terminals).
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        ws: true,
        // Behind a gateway that rewrites Origin to http://localhost:3000 (a Lunal
        // sandbox's preview URL), restore the browser's real origin: core checks
        // it against the token's `azp`, which is the real one.
        configure: (proxy) => {
          const restoreOrigin = (proxyReq: import('node:http').ClientRequest, req: import('node:http').IncomingMessage) => {
            const host = req.headers['x-forwarded-host']
            if (!host || !req.headers.origin) return
            const proto = req.headers['x-forwarded-proto'] ?? 'https'
            proxyReq.setHeader('origin', `${String(proto).split(',')[0]}://${String(host).split(',')[0]}`)
          }
          proxy.on('proxyReq', restoreOrigin)
          proxy.on('proxyReqWs', restoreOrigin)
        },
      },
    },
  },
  preview: {
    port: 3000,
  },
})
