// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
// Deployed as static assets on Cloudflare Workers (see wrangler.jsonc).
export default defineConfig({
  // Set the public origin at build time for canonical and social preview URLs.
  site: process.env.PUBLIC_SITE_URL || 'https://lunal.cloud',
  // Pages are served at /pricing/ (Cloudflare redirects /pricing there), so
  // links, canonicals and the sitemap all use the trailing slash.
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // /sitemap-index.xml for search engines. /soon is a teaser kept out of search.
  integrations: [sitemap({ filter: (page) => !page.endsWith('/soon/') })],
  vite: {
    plugins: [tailwindcss()],
  },
});
