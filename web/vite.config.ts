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
    proxy: { '/api': { target: 'http://localhost:4000', ws: true } },
  },
  preview: {
    port: 3000,
  },
})
