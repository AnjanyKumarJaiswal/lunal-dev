import { PrismaPg } from '@prisma/adapter-pg'
import { env } from '../config/env.js'
import { PrismaClient } from '../generated/prisma/client.js'

// `prisma dev` (the local database) takes one connection at a time and closes
// the others ("Server has closed the connection"): locally, the pool keeps one.
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(env.DATABASE_URL)

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL, ...(local && { max: 1 }) })

export const prisma = new PrismaClient({ adapter })
