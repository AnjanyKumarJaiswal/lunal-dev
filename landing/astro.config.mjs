// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
// Deployed as static assets on Cloudflare Workers (see wrangler.jsonc).
export default defineConfig({
  // Set the public origin at build time for canonical and social preview URLs.
  site: process.env.PUBLIC_SITE_URL || 'https://lunal.cloud',
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
});
