import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Client generation during dependency installation does not need a live
    // database. Keep migrations strict unless this is the install hook.
    url:
      process.env.PRISMA_GENERATE_ONLY === '1'
        ? (process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/generate-only')
        : env('DATABASE_URL'),
    // Separate server from `prisma dev`, used by `prisma migrate dev` only.
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
})
