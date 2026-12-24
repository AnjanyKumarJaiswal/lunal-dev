/*
 * Real Postgres integration test for the free student year: school emails,
 * documents, the admin dashboard's review, and the license they give. Clerk
 * and R2 are stand-ins.
 *
 * Run explicitly against a migrated database:
 *   pnpm --filter core exec tsx test/student-pg.test.mjs
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const adminKey = 'k'.repeat(40)
Object.assign(process.env, {
  ADMIN_API_KEY: adminKey,
  BILLING_ENABLED: 'true',
  POLAR_ACCESS_TOKEN: 'test',
  POLAR_WEBHOOK_SECRET: 'test',
  POLAR_SELFHOST_PRODUCT_ID: 'test',
  R2_ACCOUNT_ID: 'test',
  R2_ACCESS_KEY_ID: 'test',
  R2_SECRET_ACCESS_KEY: 'test',
  R2_BUCKET: 'test',
})

// R2, in memory. Polar has no price to give.
const objects = new Map()
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const request = input instanceof Request ? input : new Request(input, init)
  const url = new URL(request.url)
  if (url.hostname.endsWith('polar.sh')) return Response.json({ prices: [] })
  if (!url.hostname.endsWith('r2.cloudflarestorage.com')) return realFetch(input, init)
  const key = decodeURIComponent(url.pathname.replace('/test/', ''))
  if (request.method === 'PUT') objects.set(key, Buffer.from(await request.arrayBuffer()))
  else if (request.method === 'DELETE') objects.delete(key)
  else return objects.has(key) ? new Response(objects.get(key)) : new Response(null, { status: 404 })
  return new Response(null, { status: 200 })
}

const express = (await import('express')).default
const { prisma } = await import('../src/lib/prisma.js')
const { clerk } = await import('../src/lib/clerk.js')
const { adminRoutes } = await import('../src/admin/index.js')
const { requireLicense, billingStatus } = await import('../src/services/billing-service.js')
const { checkSchoolEmail, studentStatus, submitDocument, verifySchoolEmail } = await import('../src/services/student-service.js')

const tag = randomUUID().slice(0, 8)
const verified = new Map()
clerk.users.getUser = async (clerkId) => ({
  emailAddresses: [
    { emailAddress: 'unverified@stanford.edu', verification: { status: 'unverified' } },
    ...(verified.get(clerkId) ?? []).map((emailAddress) => ({ emailAddress, verification: { status: 'verified' } })),
  ],
})

const ids = []
const createUser = async (label, emails = []) => {
  const clerkId = `student_${label}_${tag}`
  const user = await prisma.user.create({
    data: { clerkId, email: `${label}-${tag}@example.com`, emailVerified: true, clerkUpdatedAt: new Date() },
  })
  ids.push(user.id)
  verified.set(clerkId, emails)
  return user
}
const fresh = (user) => prisma.user.findUniqueOrThrow({ where: { id: user.id } })
const code = (expected) => (error) => assert.equal(error.code, expected) === undefined
const png = new Uint8Array(Buffer.from('\x89PNG\r\n\x1a\nstudent-id', 'latin1'))

const app = express().use('/admin/v1', adminRoutes)
const server = app.listen(0)
const admin = async (path, init = {}) => {
  const res = await realFetch(`http://localhost:${server.address().port}/admin/v1/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${adminKey}`, 'Content-Type': 'application/json' },
  })
  return { status: res.status, type: res.headers.get('content-type'), body: Buffer.from(await res.arrayBuffer()) }
}
const review = (id, body) => admin(`students/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
const json = (res) => JSON.parse(res.body.toString())

try {
  // --- School email ---
  const email = `ada.${tag}@stanford.edu`
  const ada = await createUser('ada', [email, `ada.${tag}+x@stanford.edu`])
  await assert.rejects(requireLicense(ada.id), code('license_required'))
  assert.deepEqual(await checkSchoolEmail(ada, email), { school: 'Stanford University' })
  await assert.rejects(checkSchoolEmail(ada, 'ada@gmail.com'), code('not_a_school'))
  await assert.rejects(verifySchoolEmail(ada, 'unverified@stanford.edu'), code('email_unverified'))
  await assert.rejects(verifySchoolEmail(ada, 'someone@stanford.edu'), code('email_unverified'))

  // Sent twice at once: one year, one record.
  const twice = await Promise.allSettled([verifySchoolEmail(ada, email), verifySchoolEmail(ada, email)])
  assert.equal(twice.filter((r) => r.status === 'fulfilled').length, 1)
  await requireLicense(ada.id)
  const billing = await billingStatus(ada.id)
  assert.equal(billing.licensed, true)
  assert.equal(billing.licensedAt, null)
  assert.ok(Math.abs(billing.studentUntil - Date.now() - 365 * 864e5) < 2 * 864e5)
  await assert.rejects(checkSchoolEmail(await fresh(ada), email), code('already_student'))

  // The same mailbox can't give another account a year, however it's spelled.
  const eve = await createUser('eve', [`ADA.${tag}+eve@stanford.edu`])
  await assert.rejects(verifySchoolEmail(eve, `ADA.${tag}+eve@stanford.edu`), code('email_used'))

  // Over: no plan, and a renewal needs a document.
  await prisma.user.update({ where: { id: ada.id }, data: { studentUntil: new Date(Date.now() - 1000) } })
  await assert.rejects(requireLicense(ada.id), code('license_required'))
  await assert.rejects(verifySchoolEmail(await fresh(ada), email), code('document_needed'))
  assert.equal((await studentStatus(await fresh(ada))).emailAllowed, false)

  // --- Documents ---
  const bob = await createUser('bob')
  await assert.rejects(submitDocument(bob, 'Some School', new Uint8Array(Buffer.from('<html>'))), code('invalid_document'))
  const sent = await Promise.allSettled([submitDocument(bob, 'Some School', png), submitDocument(bob, 'Some School', png)])
  assert.equal(sent.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(objects.size, 1, 'the refused upload is removed')
  await assert.rejects(requireLicense(bob.id), code('license_required'))

  const list = json(await admin(`students?status=pending&q=bob-${tag}`))
  assert.equal(list.total, 1)
  const [request] = list.students
  assert.equal(request.school, 'Some School')
  assert.equal('documentKey' in request, false)
  const document = await admin(`students/${request.id}/document`)
  assert.equal(document.type, 'image/png')
  assert.deepEqual(document.body, Buffer.from(png))

  assert.equal((await review(request.id, { status: 'REJECTED', reason: 'No date on it' })).status, 200)
  assert.equal((await studentStatus(await fresh(bob))).latest.reason, 'No date on it')
  assert.equal((await review(request.id, { status: 'APPROVED' })).status, 409)
  assert.equal((await review(request.id, { status: 'nope' })).status, 400)
  assert.equal((await review('missing', { status: 'APPROVED' })).status, 404)

  await submitDocument(await fresh(bob), 'Some School', png)
  const second = json(await admin(`students?status=pending&q=bob-${tag}`)).students[0]
  assert.equal((await review(second.id, { status: 'APPROVED' })).status, 200)
  await requireLicense(bob.id)
  assert.equal(json(await admin(`users?filter=student&q=bob-${tag}`)).total, 1)

  // Renewed early: the new year starts when this one ends.
  const soon = new Date(Date.now() + 10 * 864e5)
  await prisma.user.update({ where: { id: bob.id }, data: { studentUntil: soon } })
  await submitDocument(await fresh(bob), 'Some School', png)
  const third = json(await admin(`students?status=pending&q=bob-${tag}`)).students[0]
  await review(third.id, { status: 'APPROVED' })
  assert.equal((await fresh(bob)).studentUntil.getUTCFullYear(), soon.getUTCFullYear() + 1)

  // Taken back.
  assert.equal((await review(third.id, { status: 'REVOKED' })).status, 200)
  await assert.rejects(requireLicense(bob.id), code('license_required'))
  // Every request is still there.
  assert.equal(json(await admin(`students?status=all&q=bob-${tag}`)).total, 3)
  assert.ok('studentsPending' in json(await admin('stats/overview')).totals)

  // Someone who bought it has nothing to ask for.
  const cat = await createUser('cat', ['cat@stanford.edu'])
  await prisma.user.update({ where: { id: cat.id }, data: { selfHostLicensedAt: new Date() } })
  await assert.rejects(checkSchoolEmail(await fresh(cat), 'cat@stanford.edu'), code('already_licensed'))

  console.log('student-pg: ok')
} finally {
  server.close()
  await prisma.user.deleteMany({ where: { id: { in: ids } } })
  await prisma.$disconnect()
}
