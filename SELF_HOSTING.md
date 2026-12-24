# Self-hosting Lunal

Lunal is three deployable pieces. Every variable is documented in [`core/.env.example`](core/.env.example), [`web/.env.example`](web/.env.example) and [`landing/.env.example`](landing/.env.example).

**Core (API).** Any Node 22+ host with Postgres, such as Railway or Render.

```sh
pnpm install --frozen-lockfile
pnpm build:core      # builds @lunal/shared and core
pnpm db:deploy       # applies migrations
pnpm start:core
```

| Variable | Needed | What it's for |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres. |
| `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY` | Yes | Sign-in. |
| `CREDENTIALS_ENCRYPTION_KEY` | Yes | 32 random bytes, base64. Encrypts provider keys and agent logins. Never rotate it without re-encrypting. |
| `WEB_ORIGINS` | Yes | The app's origin first, then the website's if it sells licenses. |
| `SANDBOX_API_URL` | Yes | This server's public URL, as sandboxes reach it. |
| `TRUST_PROXY` | Behind a proxy | `1` on Railway, Render and similar. |
| `PREVIEW_BASE_URL` | For previews | A wildcard DNS record (`*.preview.example.com`) pointing at core. |
| `GITHUB_APP_*` | For GitHub | A GitHub App to clone repos and open PRs (all of its values or none). |
| `R2_*` | Recommended | Cloudflare R2 for uploads (students' documents too), daemon binaries and saved work (all of its values or none). |
| `BILLING_ENABLED`, `POLAR_*` | No | Paid licenses through Polar. Off: anyone can start tasks. |
| `ADMIN_API_KEY` | No | Turns on the admin API at `/admin/v1`. |

**Web (app).** A static build. In production it's a Cloudflare Worker serving `web/dist` (`web/wrangler.jsonc`):

```sh
cd web && pnpm run build:cloudflare && npx wrangler deploy
```

Set `VITE_API_URL` (core's URL plus `/api`) and `VITE_CLERK_PUBLISHABLE_KEY` at build time. The hosted values are in `web/.env.production`.

**Landing (website).** Optional. An Astro site on Cloudflare Workers (`landing/wrangler.jsonc`), built with `pnpm run build:cloudflare` in `landing/`.

**Sandbox image.** `.github/workflows/sandbox-image.yml` builds and publishes [`core/sandbox-image/Dockerfile`](core/sandbox-image/Dockerfile). Set `SANDBOX_IMAGE` to use your own build instead of the public one.
