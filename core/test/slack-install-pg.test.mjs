/*
 * Real Postgres integration & concurrency test for Phase 2 Slack workspace
 * installation and admin ownership.
 *
 * Run explicitly against a migrated database:
 *   pnpm --filter core exec tsx test/slack-install-pg.test.mjs
 *
 * Excluded from default `vitest run` (CI runs without Postgres).
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

// Enable Slack before importing env/service modules.
process.env.SLACK_ENABLED = 'true'
process.env.SLACK_CLIENT_ID = '111.222'
process.env.SLACK_CLIENT_SECRET = 'test-client-secret'
process.env.SLACK_SIGNING_SECRET = 'test-signing-secret'
process.env.SLACK_REDIRECT_URL = 'http://localhost:3000/slack/callback'

const { prisma } = await import('../src/lib/prisma.js')
const { decryptSlackBotCredential, hashSlackChallengeToken } = await import('../src/lib/slack.js')
const {
  completeSlackOAuthCallback,
  deleteUserWithSlackCleanup,
  grantSlackIntegrationAdmin,
  listSlackInstallationAdmins,
  recoverOrphanedSlackInstallation,
  removeSlackIntegrationAdmin,
  startSlackInstall,
} = await import('../src/services/slack-install-service.js')

const runTag = randomUUID().slice(0, 8)
const teamIdA = `T_PH2_A_${runTag}`
const teamIdB = `T_PH2_B_${runTag}`
const origFetch = globalThis.fetch

const createdUserIds = []
const createdInstallationIds = []

const createUser = async (label) => {
  const user = await prisma.user.create({
    data: {
      clerkId: `clerk_ph2_${label}_${runTag}_${randomUUID().slice(0, 6)}`,
      email: `${label}-${runTag}@example.test`,
      emailVerified: true,
      firstName: label,
      clerkUpdatedAt: new Date(),
    },
  })
  createdUserIds.push(user.id)
  return user
}

const makeOAuthResponse = (overrides = {}) =>
  new Response(
    JSON.stringify({
      ok: true,
      access_token: `xoxb-test-${randomUUID()}`,
      token_type: 'bot',
      scope:
        'app_mentions:read,channels:read,chat:write,commands,groups:read,im:history,im:read,im:write',
      bot_user_id: 'U_BOT',
      app_id: 'A_APP',
      is_enterprise_install: false,
      team: { id: teamIdA, name: 'Acme Test' },
      ...overrides,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )

const stateFromUrl = (authorizeUrl) => new URL(authorizeUrl).searchParams.get('state')

const cleanup = async () => {
  globalThis.fetch = origFetch
  for (const id of createdInstallationIds) {
    await prisma.slackInstallation.deleteMany({ where: { id } }).catch(() => {})
  }
  await prisma.slackInstallation.deleteMany({ where: { slackTeamId: { in: [teamIdA, teamIdB] } } }).catch(() => {})
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {})
  await prisma.$disconnect()
}

try {
  // Always ensure local prisma dev session is on public schema.
  await prisma.$executeRawUnsafe('RESET search_path')

  const userA = await createUser('alice')
  const userB = await createUser('bob')
  const userC = await createUser('carol')

  // Private credential owned by Alice — must remain completely untouched/private.
  const aliceCred = await prisma.providerCredential.create({
    data: {
      userId: userA.id,
      kind: 'AGENT',
      provider: 'claude',
      label: 'Alice Private Key',
      secret: 'v1.fake.fake.fake',
      hint: 'sk-...test',
    },
  })

  // 1. Challenge validation: expired, wrong user, wrong session, replay.
  const startInvalid = await startSlackInstall({ userId: userA.id, sessionId: 'sess-a1' })
  const invalidState = stateFromUrl(startInvalid.authorizeUrl)
  assert.ok(invalidState, 'authorize URL should include state')

  // State stored only as hash.
  const storedChallenge = await prisma.slackOAuthChallenge.findUnique({
    where: { stateHash: hashSlackChallengeToken(invalidState) },
  })
  assert.ok(storedChallenge)
  assert.notEqual(storedChallenge.stateHash, invalidState)

  let fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls++
    return makeOAuthResponse()
  }

  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: userB.id,
        sessionId: 'sess-a1',
        code: 'code-wrong-user',
        state: invalidState,
      }),
    (err) => err?.code === 'invalid_oauth_state',
  )
  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: userA.id,
        sessionId: 'sess-wrong',
        code: 'code-wrong-session',
        state: invalidState,
      }),
    (err) => err?.code === 'invalid_oauth_state',
  )
  assert.equal(fetchCalls, 0, 'invalid user/session must fail before calling Slack')

  // Expire challenge directly in DB.
  await prisma.slackOAuthChallenge.update({
    where: { id: storedChallenge.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  })
  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: userA.id,
        sessionId: 'sess-a1',
        code: 'code-expired',
        state: invalidState,
      }),
    (err) => err?.code === 'invalid_oauth_state',
  )
  assert.equal(fetchCalls, 0, 'expired challenge must fail before calling Slack')

  // 2. Enterprise org-wide install rejection.
  const entStart = await startSlackInstall({ userId: userA.id, sessionId: 'sess-a1' })
  globalThis.fetch = async () => makeOAuthResponse({ is_enterprise_install: true, team: null })
  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: userA.id,
        sessionId: 'sess-a1',
        code: 'code-ent',
        state: stateFromUrl(entStart.authorizeUrl),
      }),
    (err) => err?.code === 'enterprise_install_not_supported',
  )
  assert.equal(await prisma.slackInstallation.count({ where: { slackTeamId: teamIdA } }), 0)

  // 3. Concurrent first-install race between Alice and Bob for same slackTeamId.
  const startA = await startSlackInstall({ userId: userA.id, sessionId: 'sess-a2' })
  const startB = await startSlackInstall({ userId: userB.id, sessionId: 'sess-b2' })
  const tokenA = `xoxb-winner-${randomUUID()}`
  const tokenB = `xoxb-loser-${randomUUID()}`
  globalThis.fetch = async (_url, init) => {
    const body = String(init?.body ?? '')
    return makeOAuthResponse({ access_token: body.includes('code-a') ? tokenA : tokenB })
  }

  const raceResults = await Promise.allSettled([
    completeSlackOAuthCallback({
      userId: userA.id,
      sessionId: 'sess-a2',
      code: 'code-a',
      state: stateFromUrl(startA.authorizeUrl),
    }),
    completeSlackOAuthCallback({
      userId: userB.id,
      sessionId: 'sess-b2',
      code: 'code-b',
      state: stateFromUrl(startB.authorizeUrl),
    }),
  ])

  const fulfilled = raceResults.filter((r) => r.status === 'fulfilled')
  const rejected = raceResults.filter((r) => r.status === 'rejected')
  assert.equal(fulfilled.length, 1, 'exactly one concurrent first-install must succeed')
  assert.equal(rejected.length, 1, 'other concurrent first-install must fail')
  assert.equal(rejected[0].reason?.code, 'not_integration_admin')

  const winnerView = fulfilled[0].value.installation
  createdInstallationIds.push(winnerView.id)
  assert.equal('secret' in winnerView, false, 'view must never expose secret')
  assert.equal('botToken' in winnerView, false, 'view must never expose botToken')

  const installations = await prisma.slackInstallation.findMany({ where: { slackTeamId: teamIdA } })
  assert.equal(installations.length, 1, 'exactly 1 installation must exist')
  const winnerRow = installations[0]
  const winnerAdminRows = await prisma.slackIntegrationAdmin.findMany({ where: { installationId: winnerRow.id } })
  assert.equal(winnerAdminRows.length, 1, 'exactly 1 initial admin must exist')
  const winnerUserId = winnerAdminRows[0].userId
  const loserUserId = winnerUserId === userA.id ? userB.id : userA.id
  const expectedWinnerToken = winnerUserId === userA.id ? tokenA : tokenB
  assert.equal(
    decryptSlackBotCredential(winnerRow.id, teamIdA, winnerRow.secret).botToken,
    expectedWinnerToken,
    'loser must not overwrite winner bot token',
  )

  // Replaying consumed state fails without calling Slack.
  fetchCalls = 0
  globalThis.fetch = async () => {
    fetchCalls++
    return makeOAuthResponse()
  }
  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: userA.id,
        sessionId: 'sess-a2',
        code: 'code-a-replay',
        state: stateFromUrl(startA.authorizeUrl),
      }),
    (err) => err?.code === 'invalid_oauth_state',
  )
  assert.equal(fetchCalls, 0)

  // Alice's private credential untouched.
  const credAfter = await prisma.providerCredential.findUnique({ where: { id: aliceCred.id } })
  assert.equal(credAfter.userId, userA.id)
  assert.equal(credAfter.label, 'Alice Private Key')

  // 4. Non-admin cannot reinstall/replace token OR start reinstall for the installation.
  await assert.rejects(
    () =>
      startSlackInstall({
        userId: loserUserId,
        sessionId: 'sess-loser',
        installationId: winnerRow.id,
      }),
    (err) => err?.code === 'not_integration_admin',
  )

  const nonAdminFreshStart = await startSlackInstall({ userId: loserUserId, sessionId: 'sess-loser' })
  globalThis.fetch = async () => makeOAuthResponse({ access_token: 'xoxb-attacker-token' })
  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: loserUserId,
        sessionId: 'sess-loser',
        code: 'code-hijack',
        state: stateFromUrl(nonAdminFreshStart.authorizeUrl),
      }),
    (err) => err?.code === 'not_integration_admin',
  )
  const afterHijack = await prisma.slackInstallation.findUnique({ where: { id: winnerRow.id } })
  assert.equal(afterHijack.version, 1)
  assert.equal(decryptSlackBotCredential(afterHijack.id, teamIdA, afterHijack.secret).botToken, expectedWinnerToken)

  // 5. Reinstall challenge with mismatched workspace ID fails cleanly.
  const reinstallMismatch = await startSlackInstall({
    userId: winnerUserId,
    sessionId: 'sess-win-re',
    installationId: winnerRow.id,
  })
  globalThis.fetch = async () =>
    makeOAuthResponse({ team: { id: teamIdB, name: 'Different Workspace' }, access_token: 'xoxb-other' })
  await assert.rejects(
    () =>
      completeSlackOAuthCallback({
        userId: winnerUserId,
        sessionId: 'sess-win-re',
        code: 'code-mismatch',
        state: stateFromUrl(reinstallMismatch.authorizeUrl),
      }),
    (err) => err?.code === 'workspace_mismatch',
  )
  assert.equal(await prisma.slackInstallation.count({ where: { slackTeamId: teamIdB } }), 0)

  // 6. Authorized admin reinstall preserves policy, replaces token, bumps version,
  //    invalidates pending link challenges, and warns on removed optional scopes.
  await prisma.slackInstallation.update({
    where: { id: winnerRow.id },
    data: { dmEnabled: true, threadContextEnabled: true, fileImportEnabled: true },
  })
  const pendingLink = await prisma.slackAccountLinkChallenge.create({
    data: {
      tokenHash: hashSlackChallengeToken(`link-${randomUUID()}`),
      installationId: winnerRow.id,
      slackTeamId: teamIdA,
      slackUserId: 'U_SLK_1',
      installationVersion: 1,
      expiresAt: new Date(Date.now() + 60_000),
    },
  })
  const reinstallOk = await startSlackInstall({
    userId: winnerUserId,
    sessionId: 'sess-win-re2',
    installationId: winnerRow.id,
  })
  const earlierAuthorization = await startSlackInstall({
    userId: winnerUserId,
    sessionId: 'sess-win-stale',
    installationId: winnerRow.id,
  })
  const newToken = `xoxb-reinstalled-${randomUUID()}`
  globalThis.fetch = async () =>
    makeOAuthResponse({
      access_token: newToken,
      scope: 'app_mentions:read,channels:read,chat:write,commands,groups:read,im:history,im:read,im:write',
    })
  const reinstalled = await completeSlackOAuthCallback({
    userId: winnerUserId,
    sessionId: 'sess-win-re2',
    code: 'code-reinstall-ok',
    state: stateFromUrl(reinstallOk.authorizeUrl),
  })
  assert.equal(reinstalled.created, false)
  assert.equal(reinstalled.installation.version, 2)
  assert.equal(reinstalled.installation.dmEnabled, true, 'policy preserved on reinstall')
  assert.equal(reinstalled.installation.threadContextEnabled, true)
  assert.equal(reinstalled.warnings.length, 2, 'warns for both missing optional scopes')
  const updatedRow = await prisma.slackInstallation.findUnique({ where: { id: winnerRow.id } })
  assert.equal(decryptSlackBotCredential(updatedRow.id, teamIdA, updatedRow.secret).botToken, newToken)
  const linkAfter = await prisma.slackAccountLinkChallenge.findUnique({ where: { id: pendingLink.id } })
  assert.ok(linkAfter.invalidatedAt, 'pending link challenge must be invalidated on reinstall')

  await assert.rejects(
    () => completeSlackOAuthCallback({
      userId: winnerUserId,
      sessionId: 'sess-win-stale',
      code: 'code-reinstall-stale',
      state: stateFromUrl(earlierAuthorization.authorizeUrl),
    }),
    { code: 'stale_slack_installation' },
  )
  assert.equal(
    (await prisma.slackInstallation.findUniqueOrThrow({ where: { id: winnerRow.id } })).version,
    2,
    'an older authorization cannot replace the current installation',
  )

  // 7. Admin grant requires an active Slack link and never discloses Lunal email/profile.
  await assert.rejects(
    () =>
      grantSlackIntegrationAdmin({
        installationId: winnerRow.id,
        actorUserId: winnerUserId,
        targetUserId: userC.id,
      }),
    (err) => err?.status === 404,
  )
  // Unlinked row must still be rejected.
  const carolLink = await prisma.slackIdentityLink.create({
    data: {
      installationId: winnerRow.id,
      slackTeamId: teamIdA,
      slackUserId: `U_CAROL_${runTag}`,
      slackDisplayName: 'Carol Slack',
      slackUsername: 'carol',
      userId: userC.id,
      status: 'UNLINKED',
      unlinkedAt: new Date(),
    },
  })
  await assert.rejects(
    () =>
      grantSlackIntegrationAdmin({
        installationId: winnerRow.id,
        actorUserId: winnerUserId,
        targetUserId: userC.id,
      }),
    (err) => err?.status === 404,
  )
  // Active link for blocked/unverified user must be rejected.
  await prisma.slackIdentityLink.update({
    where: { id: carolLink.id },
    data: { status: 'ACTIVE', unlinkedAt: null },
  })
  await prisma.user.update({ where: { id: userC.id }, data: { emailVerified: false } })
  await assert.rejects(
    () =>
      grantSlackIntegrationAdmin({
        installationId: winnerRow.id,
        actorUserId: winnerUserId,
        targetUserId: userC.id,
      }),
    (err) => err?.code === 'target_user_ineligible',
  )
  await prisma.user.update({ where: { id: userC.id }, data: { emailVerified: true } })

  const grantedView = await grantSlackIntegrationAdmin({
    installationId: winnerRow.id,
    actorUserId: winnerUserId,
    targetUserId: userC.id,
  })
  assert.equal('email' in grantedView, false, 'admin view must never expose Lunal email')
  assert.equal('firstName' in grantedView, false, 'admin view must never expose Lunal profile fields')
  assert.equal(grantedView.slackUserId, `U_CAROL_${runTag}`)
  assert.equal(grantedView.slackDisplayName, 'Carol Slack')

  const adminsTwo = await listSlackInstallationAdmins(winnerRow.id, winnerUserId)
  assert.equal(adminsTwo.length, 2)
  for (const admin of adminsTwo) {
    assert.equal('email' in admin, false, 'admin list must never expose Lunal email')
  }

  // Concurrent mutual removal: exactly 1 succeeds, 1 fails with cannot_remove_last_admin.
  const mutual = await Promise.allSettled([
    removeSlackIntegrationAdmin({
      installationId: winnerRow.id,
      actorUserId: winnerUserId,
      targetUserId: userC.id,
    }),
    removeSlackIntegrationAdmin({
      installationId: winnerRow.id,
      actorUserId: userC.id,
      targetUserId: winnerUserId,
    }),
  ])
  const rmOk = mutual.filter((r) => r.status === 'fulfilled')
  const rmFail = mutual.filter((r) => r.status === 'rejected')
  assert.equal(rmOk.length, 1, 'exactly one mutual admin removal may succeed')
  assert.equal(rmFail.length, 1, 'other mutual admin removal must be rejected')
  // Either the revoked caller is rejected as not_integration_admin or blocked by the last-admin check.
  assert.ok(
    ['not_integration_admin', 'cannot_remove_last_admin'].includes(rmFail[0].reason?.code),
    `unexpected failure code: ${rmFail[0].reason?.code}`,
  )

  const remainingAdmins = await prisma.slackIntegrationAdmin.findMany({ where: { installationId: winnerRow.id } })
  assert.equal(remainingAdmins.length, 1, 'must never leave 0 admins')

  // Attempting to remove the last remaining admin concurrently fails cleanly for every request.
  const lastAdminId = remainingAdmins[0].userId
  const lastRace = await Promise.allSettled([
    removeSlackIntegrationAdmin({ installationId: winnerRow.id, actorUserId: lastAdminId, targetUserId: lastAdminId }),
    removeSlackIntegrationAdmin({ installationId: winnerRow.id, actorUserId: lastAdminId, targetUserId: lastAdminId }),
  ])
  for (const res of lastRace) {
    assert.equal(res.status, 'rejected')
    assert.equal(res.reason?.code, 'cannot_remove_last_admin')
  }

  // 8. Deleting the last admin user cleanly disconnects the installation instead of orphaning it.
  const versionBeforeDelete = (await prisma.slackInstallation.findUnique({ where: { id: winnerRow.id } })).version
  const pendingLinkForDelete = await prisma.slackAccountLinkChallenge.create({
    data: {
      tokenHash: hashSlackChallengeToken(`link-del-${randomUUID()}`),
      installationId: winnerRow.id,
      slackTeamId: teamIdA,
      slackUserId: 'U_SLK_DEL',
      installationVersion: versionBeforeDelete,
      expiresAt: new Date(Date.now() + 60_000),
    },
  })
  const pendingOAuthForDelete = await prisma.slackOAuthChallenge.create({
    data: {
      stateHash: hashSlackChallengeToken(`oauth-del-${randomUUID()}`),
      userId: lastAdminId,
      sessionId: 'sess-del',
      installationId: winnerRow.id,
      expiresAt: new Date(Date.now() + 60_000),
    },
  })
  // Grant a second admin first and delete the non-last admin: installation must stay ACTIVE.
  const userD = await createUser('dave')
  await prisma.slackIdentityLink.create({
    data: {
      installationId: winnerRow.id,
      slackTeamId: teamIdA,
      slackUserId: `U_DAVE_${runTag}`,
      userId: userD.id,
      status: 'ACTIVE',
    },
  })
  await grantSlackIntegrationAdmin({
    installationId: winnerRow.id,
    actorUserId: lastAdminId,
    targetUserId: userD.id,
  })
  await deleteUserWithSlackCleanup({ id: userD.id })
  const afterNonLastDelete = await prisma.slackInstallation.findUnique({ where: { id: winnerRow.id } })
  assert.equal(afterNonLastDelete.status, 'ACTIVE', 'deleting non-last admin must keep installation ACTIVE')
  assert.ok(afterNonLastDelete.secret, 'secret must remain when another admin exists')

  let revokeCalled = false
  globalThis.fetch = async (url) => {
    if (String(url).includes('auth.revoke')) {
      revokeCalled = true
      return new Response(JSON.stringify({ ok: true, revoked: true }), { status: 200 })
    }
    throw new Error(`unexpected fetch: ${url}`)
  }
  await deleteUserWithSlackCleanup({ id: lastAdminId })
  assert.equal(revokeCalled, true, 'last-admin deletion should attempt best-effort auth.revoke')
  const afterLastDelete = await prisma.slackInstallation.findUnique({ where: { id: winnerRow.id } })
  assert.equal(afterLastDelete.status, 'DISCONNECTED', 'last-admin deletion must disconnect installation')
  assert.equal(afterLastDelete.secret, null, 'last-admin deletion must wipe stored bot credential')
  assert.equal(afterLastDelete.version, versionBeforeDelete + 1, 'version must bump on disconnect')
  assert.equal(afterLastDelete.lastError, 'last_admin_deleted')
  assert.ok(afterLastDelete.disconnectedAt)
  const delLinkAfter = await prisma.slackAccountLinkChallenge.findUnique({ where: { id: pendingLinkForDelete.id } })
  assert.ok(delLinkAfter.invalidatedAt, 'pending link challenge must be invalidated on last-admin deletion')
  const delOAuthAfter = await prisma.slackOAuthChallenge.findUnique({ where: { id: pendingOAuthForDelete.id } })
  assert.equal(delOAuthAfter, null, 'deleted user OAuth challenge cascades away')

  const replacement = await createUser('replacement')
  await recoverOrphanedSlackInstallation(afterLastDelete.slackTeamId, replacement.id)
  await assert.rejects(
    () => recoverOrphanedSlackInstallation(afterLastDelete.slackTeamId, replacement.id),
    { code: 'slack_installation_not_orphaned' },
  )
  const recoveryStart = await startSlackInstall({
    userId: replacement.id,
    sessionId: 'sess-recovery',
    installationId: winnerRow.id,
  })
  assert.ok(stateFromUrl(recoveryStart.authorizeUrl))

  globalThis.fetch = async () => makeOAuthResponse({ access_token: `xoxb-recovered-${randomUUID()}` })
  const recovered = await completeSlackOAuthCallback({
    userId: replacement.id,
    sessionId: 'sess-recovery',
    code: 'code-recovery',
    state: stateFromUrl(recoveryStart.authorizeUrl),
  })
  assert.equal(recovered.installation.status, 'ACTIVE')
  assert.equal(recovered.installation.dmEnabled, true, 'operator recovery preserves workspace policy')

  // Audit trail recorded all changes cleanly.
  const audits = await prisma.slackAdminAuditEvent.findMany({
    where: { installationId: winnerRow.id },
    orderBy: { createdAt: 'asc' },
  })
  const actions = audits.map((a) => a.action)
  assert.ok(actions.includes('INSTALLED'))
  assert.ok(actions.includes('REINSTALLED'))
  assert.ok(actions.includes('ADMIN_GRANTED'))
  assert.ok(actions.includes('ADMIN_REVOKED'))
  assert.ok(actions.includes('DISCONNECTED'))

  console.log('PASS: Phase 2 Postgres integration & concurrency checks all passed')
} finally {
  await cleanup()
}
