/*
 * Real Postgres integration & concurrency test for Phase 3 Slack personal
 * account linking, preview, confirm, unlink, and raw-body slash command flow.
 *
 * Run explicitly against a migrated database:
 *   pnpm --filter core exec tsx test/slack-link-pg.test.mjs
 */
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import http from 'node:http'

process.env.SLACK_ENABLED = 'true'
process.env.SLACK_CLIENT_ID = '111.222'
process.env.SLACK_CLIENT_SECRET = 'test-client-secret'
process.env.SLACK_SIGNING_SECRET = 'test-signing-secret-phase3'
process.env.SLACK_REDIRECT_URL = 'http://localhost:3000/slack/callback'

const { app } = await import('../src/app.js')
const { prisma } = await import('../src/lib/prisma.js')
const { hashSlackChallengeToken } = await import('../src/lib/slack.js')
const { confirmSlackLinkChallenge, createSlackLinkChallenge, previewSlackLinkChallenge, unlinkSlackIdentity } =
  await import('../src/services/slack-link-service.js')

const runTag = randomUUID().slice(0, 8)
const teamIdA = `T_PH3_A_${runTag}`
const teamIdB = `T_PH3_B_${runTag}`
const createdUserIds = []
const createdInstallationIds = []

const createUser = async (label, email = `${label}-${runTag}@example.test`) => {
  const user = await prisma.user.create({
    data: {
      clerkId: `clerk_ph3_${label}_${runTag}_${randomUUID().slice(0, 6)}`,
      email,
      emailVerified: true,
      firstName: label,
      clerkUpdatedAt: new Date(),
    },
  })
  createdUserIds.push(user.id)
  return user
}

const signSlack = (rawBody, timestamp, secret = process.env.SLACK_SIGNING_SECRET) =>
  `v0=${createHmac('sha256', secret).update(`v0:${timestamp}:`).update(rawBody).digest('hex')}`

const postCommand = (baseUrl, rawBody, headers = {}) =>
  fetch(`${baseUrl}/api/webhooks/slack/commands`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      ...headers,
    },
    body: rawBody,
  })

const server = http.createServer(app)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const addr = server.address()
const baseUrl = `http://127.0.0.1:${addr.port}`

const cleanup = async () => {
  await new Promise((resolve) => server.close(resolve))
  await prisma.slackInstallation.deleteMany({ where: { id: { in: createdInstallationIds } } }).catch(() => {})
  await prisma.slackInstallation.deleteMany({ where: { slackTeamId: { in: [teamIdA, teamIdB] } } }).catch(() => {})
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {})
  await prisma.$disconnect()
}

try {
  await prisma.$executeRawUnsafe('RESET search_path')

  const sharedEmail = `same-${runTag}@example.test`
  const userA = await createUser('alice', sharedEmail)
  const userB = await createUser('bob', sharedEmail)

  const installA = await prisma.slackInstallation.create({
    data: {
      slackTeamId: teamIdA,
      teamName: 'Workspace Alpha',
      status: 'ACTIVE',
      version: 1,
      policyVersion: 1,
    },
  })
  createdInstallationIds.push(installA.id)

  const installB = await prisma.slackInstallation.create({
    data: {
      slackTeamId: teamIdB,
      teamName: 'Workspace Beta',
      status: 'ACTIVE',
      version: 1,
      policyVersion: 1,
    },
  })
  createdInstallationIds.push(installB.id)

  // 1. Raw-body slash command signature enforcement.
  const cmdBody = new URLSearchParams({
    team_id: teamIdA,
    user_id: `U_ALICE_${runTag}`,
    user_name: 'alice_slack',
    command: '/lunal',
    text: 'link',
  }).toString()
  const nowSec = String(Math.floor(Date.now() / 1000))

  const badSigRes = await postCommand(baseUrl, cmdBody, {
    'x-slack-request-timestamp': nowSec,
    'x-slack-signature': 'v0=' + '0'.repeat(64),
  })
  assert.equal(badSigRes.status, 401)

  const staleTs = String(Math.floor(Date.now() / 1000) - 600)
  const staleRes = await postCommand(baseUrl, cmdBody, {
    'x-slack-request-timestamp': staleTs,
    'x-slack-signature': signSlack(cmdBody, staleTs),
  })
  assert.equal(staleRes.status, 401)

  const validRes = await postCommand(baseUrl, cmdBody, {
    'x-slack-request-timestamp': nowSec,
    'x-slack-signature': signSlack(cmdBody, nowSec),
  })
  assert.equal(validRes.status, 200)
  const validPayload = await validRes.json()
  assert.equal(validPayload.response_type, 'ephemeral')
  const urlMatch = validPayload.text.match(/https?:\/\/[^\s]+\/slack\/link\?token=([^\s]+)/)
  assert.ok(urlMatch, 'ephemeral reply must include /slack/link?token=...')
  const rawTokenA = decodeURIComponent(urlMatch[1])

  // Stored only as SHA-256 hash.
  const challengeRow = await prisma.slackAccountLinkChallenge.findUnique({
    where: { tokenHash: hashSlackChallengeToken(rawTokenA) },
  })
  assert.ok(challengeRow)
  assert.notEqual(challengeRow.tokenHash, rawTokenA)

  // 2. Preview is strictly read-only and never links or consumes.
  const preview1 = await previewSlackLinkChallenge({ token: rawTokenA, viewerUserId: userA.id })
  const preview2 = await previewSlackLinkChallenge({ token: rawTokenA, viewerUserId: userB.id })
  assert.equal(preview1.teamName, 'Workspace Alpha')
  assert.equal(preview1.slackUsername, 'alice_slack')
  assert.equal(preview1.alreadyLinkedToSelf, false)
  assert.equal(preview2.alreadyLinkedToAnotherAccount, false)
  assert.equal(await prisma.slackIdentityLink.count({ where: { installationId: installA.id } }), 0)

  const stillUnused = await prisma.slackAccountLinkChallenge.findUnique({ where: { id: challengeRow.id } })
  assert.equal(stillUnused.consumedAt, null)

  // 3. Matching email NEVER auto-links.
  assert.equal(await prisma.slackIdentityLink.count({ where: { userId: { in: [userA.id, userB.id] } } }), 0)

  // 4. Concurrent claim of the same token: exactly 1 succeeds, 1 fails.
  const claimRace = await Promise.allSettled([
    confirmSlackLinkChallenge({ token: rawTokenA, userId: userA.id }),
    confirmSlackLinkChallenge({ token: rawTokenA, userId: userB.id }),
  ])
  const okClaims = claimRace.filter((r) => r.status === 'fulfilled')
  const failClaims = claimRace.filter((r) => r.status === 'rejected')
  assert.equal(okClaims.length, 1, 'exactly one concurrent confirm must succeed')
  assert.equal(failClaims.length, 1, 'other concurrent confirm must fail')
  assert.equal(failClaims[0].reason?.code, 'link_challenge_invalid')

  const ownerUserId =
    okClaims[0].value.userId ??
    (await prisma.slackIdentityLink.findFirst({ where: { installationId: installA.id, status: 'ACTIVE' } })).userId
  const otherUserId = ownerUserId === userA.id ? userB.id : userA.id
  const ownerLink = await prisma.slackIdentityLink.findUnique({
    where: { installationId_userId: { installationId: installA.id, userId: ownerUserId } },
  })
  assert.equal(ownerLink.status, 'ACTIVE')
  assert.equal(ownerLink.version, 1)

  // 5. Replayed token fails cleanly.
  await assert.rejects(
    () => confirmSlackLinkChallenge({ token: rawTokenA, userId: otherUserId }),
    (err) => err?.code === 'link_challenge_invalid',
  )

  // 6. Fresh token for already-linked Slack user: preview hides owner PII, confirm returns 409 without PII.
  const dupTokenRes = await createSlackLinkChallenge({
    slackTeamId: teamIdA,
    slackUserId: `U_ALICE_${runTag}`,
    slackUsername: 'alice_slack',
  })
  assert.equal(dupTokenRes.ok, true)
  const dupToken = new URL(dupTokenRes.linkUrl).searchParams.get('token')
  const dupPreview = await previewSlackLinkChallenge({ token: dupToken, viewerUserId: otherUserId })
  assert.equal(dupPreview.alreadyLinkedToAnotherAccount, true)
  assert.equal('ownerEmail' in dupPreview, false)
  assert.equal('ownerUserId' in dupPreview, false)
  await assert.rejects(
    () => confirmSlackLinkChallenge({ token: dupToken, userId: otherUserId }),
    (err) => err?.code === 'slack_identity_already_linked' && !err.message.includes(sharedEmail),
  )

  // 7. Two users link independently in the same workspace.
  const bobTokenRes = await createSlackLinkChallenge({
    slackTeamId: teamIdA,
    slackUserId: `U_BOB_${runTag}`,
    slackUsername: 'bob_slack',
  })
  assert.equal(bobTokenRes.ok, true)
  const bobToken = new URL(bobTokenRes.linkUrl).searchParams.get('token')
  const bobLink = await confirmSlackLinkChallenge({ token: bobToken, userId: otherUserId })
  assert.equal(bobLink.status, 'ACTIVE')
  assert.equal(bobLink.slackUserId, `U_BOB_${runTag}`)

  // Owner cannot link a second Slack identity in the same workspace without unlinking first.
  const ownerSecondRes = await createSlackLinkChallenge({
    slackTeamId: teamIdA,
    slackUserId: `U_EXTRA_${runTag}`,
  })
  const ownerSecondToken = new URL(ownerSecondRes.linkUrl).searchParams.get('token')
  await assert.rejects(
    () => confirmSlackLinkChallenge({ token: ownerSecondToken, userId: ownerUserId }),
    (err) => err?.code === 'workspace_already_linked',
  )

  // 8. Expired and stale installationVersion challenges fail cleanly.
  const expiredRes = await createSlackLinkChallenge({
    slackTeamId: teamIdA,
    slackUserId: `U_EXP_${runTag}`,
  })
  const expiredToken = new URL(expiredRes.linkUrl).searchParams.get('token')
  await prisma.slackAccountLinkChallenge.update({
    where: { tokenHash: hashSlackChallengeToken(expiredToken) },
    data: { expiresAt: new Date(Date.now() - 1000) },
  })
  await assert.rejects(
    () => confirmSlackLinkChallenge({ token: expiredToken, userId: ownerUserId }),
    (err) => err?.code === 'link_challenge_expired',
  )

  const staleVerRes = await createSlackLinkChallenge({
    slackTeamId: teamIdB,
    slackUserId: `U_BETA_${runTag}`,
  })
  const staleVerToken = new URL(staleVerRes.linkUrl).searchParams.get('token')
  await prisma.slackInstallation.update({ where: { id: installB.id }, data: { version: 2 } })
  await assert.rejects(
    () => confirmSlackLinkChallenge({ token: staleVerToken, userId: ownerUserId }),
    (err) => err?.code === 'link_challenge_stale',
  )

  // 9. Unlink affects ONLY calling user, bumps link version, and invalidates pending challenges.
  const pendingForOwner = await createSlackLinkChallenge({
    slackTeamId: teamIdA,
    slackUserId: `U_ALICE_${runTag}`,
  })
  const pendingOwnerToken = new URL(pendingForOwner.linkUrl).searchParams.get('token')

  const unlinked = await unlinkSlackIdentity({ installationId: installA.id, userId: ownerUserId })
  assert.equal(unlinked.status, 'UNLINKED')
  assert.equal(unlinked.version, 2)
  assert.ok(unlinked.unlinkedAt)

  // Other user's link remains completely untouched.
  const bobStillActive = await prisma.slackIdentityLink.findUnique({
    where: { installationId_userId: { installationId: installA.id, userId: otherUserId } },
  })
  assert.equal(bobStillActive.status, 'ACTIVE')
  assert.equal(bobStillActive.version, 1)

  // Pending challenge for unlinked user is invalidated.
  const pendingRow = await prisma.slackAccountLinkChallenge.findUnique({
    where: { tokenHash: hashSlackChallengeToken(pendingOwnerToken) },
  })
  assert.ok(pendingRow.invalidatedAt)
  await assert.rejects(
    () => confirmSlackLinkChallenge({ token: pendingOwnerToken, userId: ownerUserId }),
    (err) => err?.code === 'link_challenge_invalid',
  )

  // 10. Claiming a previously UNLINKED Slack identity by another user clears defaultEnvironmentId.
  const envOwner = await prisma.environment.create({
    data: {
      userId: ownerUserId,
      name: `env-${runTag}`,
      repos: [{ repo: 'octocat/hello-world', branch: 'main' }],
    },
  })
  await prisma.slackIdentityLink.update({
    where: { id: ownerLink.id },
    data: { defaultEnvironmentId: envOwner.id },
  })
  // First unlink otherUserId from U_BOB, then have otherUserId claim U_ALICE.
  await unlinkSlackIdentity({ installationId: installA.id, userId: otherUserId })
  const reclaimRes = await createSlackLinkChallenge({
    slackTeamId: teamIdA,
    slackUserId: `U_ALICE_${runTag}`,
    slackUsername: 'reclaimed',
  })
  const reclaimToken = new URL(reclaimRes.linkUrl).searchParams.get('token')
  const reclaimed = await confirmSlackLinkChallenge({ token: reclaimToken, userId: otherUserId })
  assert.equal(reclaimed.status, 'ACTIVE')
  assert.equal(reclaimed.version, 3)
  assert.equal(reclaimed.defaultEnvironmentId, null, 'private defaultEnvironmentId must be cleared on transfer')

  console.log('PASS: Phase 3 Postgres & raw-body signature tests all passed')
} finally {
  await cleanup()
}
