/*
 * Real Postgres & HTTP integration test for Phase 5 Slack disconnect,
 * provider revocation events, delayed/duplicate event safety, CAS revocation
 * on API errors, and stale authorization version rejection.
 *
 * Run explicitly against a migrated database:
 *   pnpm --filter core exec tsx test/slack-revocation-pg.test.mjs
 */
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import http from 'node:http'

process.env.SLACK_ENABLED = 'true'
process.env.SLACK_CLIENT_ID = '111.222'
process.env.SLACK_CLIENT_SECRET = 'test-client-secret'
process.env.SLACK_SIGNING_SECRET = 'test-signing-secret-phase5'
process.env.SLACK_REDIRECT_URL = 'http://localhost:3000/slack/callback'

const { app } = await import('../src/app.js')
const { prisma } = await import('../src/lib/prisma.js')
const { encryptSlackBotCredential, hashSlackChallengeToken } = await import('../src/lib/slack.js')
const { authorizeSlackAction } = await import('../src/services/slack-auth-service.js')
const {
  disconnectSlackInstallation,
  markSlackInstallationReconnectRequired,
} = await import('../src/services/slack-revocation-service.js')
const { unlinkSlackIdentity } = await import('../src/services/slack-link-service.js')

const runTag = randomUUID().slice(0, 8)
const teamIdA = `T_PH5_A_${runTag}`
const teamIdB = `T_PH5_B_${runTag}`
const origFetch = globalThis.fetch

const createdUserIds = []
const createdInstallationIds = []

const createUser = async (label) => {
  const user = await prisma.user.create({
    data: {
      clerkId: `clerk_ph5_${label}_${runTag}_${randomUUID().slice(0, 6)}`,
      email: `${label}-${runTag}@example.test`,
      emailVerified: true,
      firstName: label,
      clerkUpdatedAt: new Date(),
    },
  })
  createdUserIds.push(user.id)
  return user
}

const createActiveInstallation = async (teamId, adminUserId, opts = {}) => {
  const id = randomUUID()
  const scopes = [
    'app_mentions:read',
    'channels:read',
    'chat:write',
    'commands',
    'groups:read',
    'im:history',
    'im:read',
    'im:write',
  ]
  const inst = await prisma.slackInstallation.create({
    data: {
      id,
      slackTeamId: teamId,
      teamName: opts.name ?? teamId,
      appId: opts.appId ?? 'A_LUNAL',
      botUserId: opts.botUserId ?? 'U_BOT_1',
      status: 'ACTIVE',
      version: opts.version ?? 1,
      policyVersion: 1,
      dmEnabled: true,
      grantedScopes: scopes,
      lastVerifiedAt: opts.lastVerifiedAt ?? new Date(),
      secret: encryptSlackBotCredential(id, teamId, {
        botToken: opts.botToken ?? `xoxb-ph5-${randomUUID()}`,
        teamId,
        botUserId: opts.botUserId ?? 'U_BOT_1',
        appId: opts.appId ?? 'A_LUNAL',
        scope: scopes.join(' '),
        tokenType: 'bot',
      }),
      admins: {
        create: { userId: adminUserId, grantedByUserId: adminUserId },
      },
    },
  })
  createdInstallationIds.push(inst.id)
  return inst
}

const signSlack = (rawBody, timestamp, secret = process.env.SLACK_SIGNING_SECRET) =>
  `v0=${createHmac('sha256', secret).update(`v0:${timestamp}:`).update(rawBody).digest('hex')}`

const server = http.createServer(app)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const addr = server.address()
const baseUrl = `http://127.0.0.1:${addr.port}`

const postEvent = async (payload, overrides = {}) => {
  const rawBody = JSON.stringify(payload)
  const ts = overrides.timestamp ?? String(Math.floor(Date.now() / 1000))
  const sig = overrides.signature ?? signSlack(rawBody, ts)
  const res = await origFetch(`${baseUrl}/api/webhooks/slack/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-slack-request-timestamp': ts,
      'x-slack-signature': sig,
    },
    body: rawBody,
  })
  return { status: res.status, body: await res.json().catch(() => null) }
}

const cleanup = async () => {
  globalThis.fetch = origFetch
  await new Promise((resolve) => server.close(resolve))
  await prisma.slackInstallation.deleteMany({ where: { id: { in: createdInstallationIds } } }).catch(() => {})
  await prisma.slackInstallation.deleteMany({ where: { slackTeamId: { in: [teamIdA, teamIdB] } } }).catch(() => {})
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {})
  await prisma.$disconnect()
}

try {
  await prisma.$executeRawUnsafe('RESET search_path')

  const admin = await createUser('admin')
  const member = await createUser('member')

  // 1. url_verification requires valid signature BEFORE responding.
  const badChallenge = await postEvent(
    { type: 'url_verification', challenge: 'secret-challenge' },
    { signature: 'v0=' + 'f'.repeat(64) },
  )
  assert.equal(badChallenge.status, 401)

  const okChallenge = await postEvent({ type: 'url_verification', challenge: 'hello-slack' })
  assert.equal(okChallenge.status, 200)
  assert.deepEqual(okChallenge.body, { challenge: 'hello-slack' })

  // 2. Disconnect with provider revocation success.
  const instA = await createActiveInstallation(teamIdA, admin.id, {
    lastVerifiedAt: new Date(Date.now() - 10_000),
  })
  const instB = await createActiveInstallation(teamIdB, admin.id, {
    lastVerifiedAt: new Date(Date.now() - 10_000),
  })
  const memberLinkA = await prisma.slackIdentityLink.create({
    data: {
      installationId: instA.id,
      slackTeamId: teamIdA,
      slackUserId: `U_MEM_A_${runTag}`,
      userId: member.id,
      status: 'ACTIVE',
      version: 1,
    },
  })
  const authBeforeDisconnect = await authorizeSlackAction({
    slackTeamId: teamIdA,
    slackUserId: memberLinkA.slackUserId,
    isDm: true,
  })
  assert.equal(authBeforeDisconnect.allowed, true)

  const pendingLink = await prisma.slackAccountLinkChallenge.create({
    data: {
      tokenHash: hashSlackChallengeToken(`ph5-link-${randomUUID()}`),
      installationId: instA.id,
      slackTeamId: teamIdA,
      slackUserId: 'U_PEND',
      installationVersion: instA.version,
      expiresAt: new Date(Date.now() + 60_000),
    },
  })
  const pendingOAuth = await prisma.slackOAuthChallenge.create({
    data: {
      stateHash: hashSlackChallengeToken(`ph5-oauth-${randomUUID()}`),
      userId: admin.id,
      sessionId: 'sess-ph5',
      installationId: instA.id,
      expiresAt: new Date(Date.now() + 60_000),
    },
  })

  // Non-admin cannot disconnect.
  await assert.rejects(
    () => disconnectSlackInstallation({ installationId: instA.id, actorUserId: member.id }),
    (err) => err?.code === 'not_integration_admin',
  )

  globalThis.fetch = async (url) => {
    if (String(url).includes('auth.revoke')) {
      return new Response(JSON.stringify({ ok: true, revoked: true }), { status: 200 })
    }
    throw new Error(`unexpected fetch: ${url}`)
  }
  const discOk = await disconnectSlackInstallation({ installationId: instA.id, actorUserId: admin.id })
  assert.equal(discOk.disconnected, true)
  assert.equal(discOk.providerRevoked, true)
  assert.equal(discOk.warning, null)
  assert.equal(discOk.installation.status, 'DISCONNECTED')
  assert.equal(discOk.installation.version, 2)

  const instAAfter = await prisma.slackInstallation.findUnique({ where: { id: instA.id } })
  assert.equal(instAAfter.secret, null)
  assert.ok(instAAfter.disconnectedAt)
  assert.ok((await prisma.slackAccountLinkChallenge.findUnique({ where: { id: pendingLink.id } })).invalidatedAt)
  assert.ok((await prisma.slackOAuthChallenge.findUnique({ where: { id: pendingOAuth.id } })).consumedAt)

  // Auth rejects stale pre-disconnect version AND inactive installation.
  const authAfterDisconnect = await authorizeSlackAction({
    slackTeamId: teamIdA,
    slackUserId: memberLinkA.slackUserId,
    isDm: true,
    expectedVersions: authBeforeDisconnect.versions,
  })
  assert.equal(authAfterDisconnect.allowed, false)
  assert.equal(authAfterDisconnect.reason, 'installation_inactive')

  // Workspace B is completely unaffected!
  const instBCheck = await prisma.slackInstallation.findUnique({ where: { id: instB.id } })
  assert.equal(instBCheck.status, 'ACTIVE')
  assert.ok(instBCheck.secret)

  // 3. Disconnect when Slack revoke fails STILL disconnects locally and returns warning.
  globalThis.fetch = async () => {
    throw new Error('network down')
  }
  const discWarn = await disconnectSlackInstallation({ installationId: instB.id, actorUserId: admin.id })
  assert.equal(discWarn.disconnected, true)
  assert.equal(discWarn.providerRevoked, false)
  assert.ok(discWarn.warning && discWarn.warning.length > 0)
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).status, 'DISCONNECTED')

  // 4. Delayed/duplicate lifecycle events never kill a newer reinstall.
  const reinstallBaseSec = Math.floor(Date.now() / 1000)
  const reinstallTime = new Date(reinstallBaseSec * 1000 + 700)
  await prisma.slackInstallation.update({
    where: { id: instB.id },
    data: {
      status: 'ACTIVE',
      version: 5,
      lastVerifiedAt: reinstallTime,
      secret: encryptSlackBotCredential(instB.id, teamIdB, {
        botToken: `xoxb-fresh-${randomUUID()}`,
        teamId: teamIdB,
        botUserId: 'U_BOT_1',
        appId: 'A_LUNAL',
        scope: 'chat:write',
        tokenType: 'bot',
      }),
    },
  })

  const staleEventSec = reinstallBaseSec - 30
  const staleUninstall = await postEvent({
    type: 'event_callback',
    team_id: teamIdB,
    api_app_id: 'A_LUNAL',
    event_time: staleEventSec,
    event: { type: 'app_uninstalled' },
  })
  assert.equal(staleUninstall.status, 200)
  assert.equal(staleUninstall.body.ignored, 'stale_event')
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).status, 'ACTIVE')

  // A same-second event cannot invalidate a token Slack still accepts.
  globalThis.fetch = async (url) => {
    assert.match(String(url), /auth\.test$/)
    return Response.json({ ok: true, team_id: teamIdB, user_id: 'U_BOT_1' })
  }
  const sameSecondUninstall = await postEvent({
    type: 'event_callback',
    team_id: teamIdB,
    api_app_id: 'A_LUNAL',
    event_time: reinstallBaseSec,
    event: { type: 'app_uninstalled' },
  })
  assert.equal(sameSecondUninstall.status, 200)
  assert.equal(sameSecondUninstall.body.ignored, 'stale_event')
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).status, 'ACTIVE')

  // App ID mismatch ignored.
  const wrongApp = await postEvent({
    type: 'event_callback',
    team_id: teamIdB,
    api_app_id: 'A_OTHER_APP',
    event_time: Math.floor(reinstallTime.getTime() / 1000) + 5,
    event: { type: 'app_uninstalled' },
  })
  assert.equal(wrongApp.body.ignored, 'app_id_mismatch')
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).status, 'ACTIVE')

  // tokens_revoked for user oauth token or different bot user ID ignored.
  const oauthOnly = await postEvent({
    type: 'event_callback',
    team_id: teamIdB,
    api_app_id: 'A_LUNAL',
    event_time: Math.floor(reinstallTime.getTime() / 1000) + 5,
    event: { type: 'tokens_revoked', tokens: { oauth: ['U_SOMEONE'], bot: [] } },
  })
  assert.equal(oauthOnly.body.ignored, 'non_bot_token')
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).status, 'ACTIVE')

  // Slack confirms that the credential in a same-second event was revoked.
  globalThis.fetch = async (url) => {
    assert.match(String(url), /auth\.test$/)
    return Response.json({ ok: false, error: 'token_revoked' })
  }
  const botRevoked = await postEvent({
    type: 'event_callback',
    team_id: teamIdB,
    api_app_id: 'A_LUNAL',
    event_time: reinstallBaseSec,
    event: { type: 'tokens_revoked', tokens: { bot: ['U_BOT_1'] } },
  })
  assert.equal(botRevoked.body.handled, true)
  assert.equal(botRevoked.body.action, 'reconnect_required')
  const afterRevoked = await prisma.slackInstallation.findUnique({ where: { id: instB.id } })
  assert.equal(afterRevoked.status, 'RECONNECT_REQUIRED')
  assert.equal(afterRevoked.secret, null)
  assert.equal(afterRevoked.version, 6)

  // Duplicate delivery is a no-op (version stays 6).
  const dupRevoked = await postEvent({
    type: 'event_callback',
    team_id: teamIdB,
    api_app_id: 'A_LUNAL',
    event_time: Math.floor(reinstallTime.getTime() / 1000) + 5,
    event: { type: 'tokens_revoked', tokens: { bot: ['U_BOT_1'] } },
  })
  assert.equal(dupRevoked.body.duplicate, true)
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).version, 6)

  // 5. CAS revocation on Slack API errors: stale version never clobbers reinstalled token!
  await prisma.slackInstallation.update({
    where: { id: instB.id },
    data: {
      status: 'ACTIVE',
      version: 10,
      secret: encryptSlackBotCredential(instB.id, teamIdB, {
        botToken: `xoxb-v10-${randomUUID()}`,
        teamId: teamIdB,
        botUserId: 'U_BOT_1',
        scope: 'chat:write',
        tokenType: 'bot',
      }),
    },
  })
  const staleCas = await markSlackInstallationReconnectRequired({
    installationId: instB.id,
    expectedVersion: 6,
    reason: 'token_revoked',
  })
  assert.equal(staleCas, false, 'stale CAS must not touch newer version')
  assert.equal((await prisma.slackInstallation.findUnique({ where: { id: instB.id } })).status, 'ACTIVE')

  const matchingCas = await markSlackInstallationReconnectRequired({
    installationId: instB.id,
    expectedVersion: 10,
    reason: 'token_revoked',
  })
  assert.equal(matchingCas, true)
  const afterCas = await prisma.slackInstallation.findUnique({ where: { id: instB.id } })
  assert.equal(afterCas.status, 'RECONNECT_REQUIRED')
  assert.equal(afterCas.secret, null)
  assert.equal(afterCas.version, 11)

  // 6. Unlink invalidates earlier authorization versions even if installation is later re-activated.
  await prisma.slackInstallation.update({
    where: { id: instA.id },
    data: { status: 'ACTIVE', version: 3, lastVerifiedAt: new Date() },
  })
  const authBeforeUnlink = await authorizeSlackAction({
    slackTeamId: teamIdA,
    slackUserId: memberLinkA.slackUserId,
    isDm: true,
  })
  assert.equal(authBeforeUnlink.allowed, true)
  await unlinkSlackIdentity({ installationId: instA.id, userId: member.id })
  const authAfterUnlink = await authorizeSlackAction({
    slackTeamId: teamIdA,
    slackUserId: memberLinkA.slackUserId,
    isDm: true,
    expectedVersions: authBeforeUnlink.versions,
  })
  assert.equal(authAfterUnlink.allowed, false)
  assert.equal(authAfterUnlink.reason, 'user_not_linked')

  console.log('PASS: Phase 5 disconnect, revocation, events, and CAS tests all passed')
} finally {
  await cleanup()
}
