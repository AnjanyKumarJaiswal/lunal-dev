import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
