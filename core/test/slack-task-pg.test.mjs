/* Run with pnpm --filter core exec tsx test/slack-task-pg.test.mjs against local, migrated Postgres. */
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import http from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'

process.env.SLACK_ENABLED = 'true'
process.env.SLACK_CLIENT_ID = '101.202'
process.env.SLACK_CLIENT_SECRET = 'slack-task-test-secret'
process.env.SLACK_SIGNING_SECRET = 'slack-task-test-signing'
process.env.BILLING_ENABLED = 'false'

const { app } = await import('../src/app.js')
const { prisma } = await import('../src/lib/prisma.js')
const { encryptSlackBotCredential, SLACK_REQUIRED_BOT_SCOPES } = await import('../src/lib/slack.js')
const tag = randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()
const installationId = randomUUID()
const teamId = `T${tag}`
const person = `U1${tag}`
const otherPerson = `U2${tag}`
const channelId = `C${tag}`
const dmId = `D${tag}`
const appId = 'A1234'
const origFetch = globalThis.fetch
const calls = []
const users = []

const server = http.createServer(app)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}/api/webhooks/slack`

const post = async (path, payload, valid = true) => {
  const isEvent = path === 'events'
  const raw = isEvent ? JSON.stringify(payload) : new URLSearchParams({ payload: JSON.stringify(payload) }).toString()
  const ts = String(Math.floor(Date.now() / 1000))
  const signature = createHmac('sha256', process.env.SLACK_SIGNING_SECRET).update(`v0:${ts}:${raw}`).digest('hex')
  const res = await origFetch(`${base}/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': isEvent ? 'application/json' : 'application/x-www-form-urlencoded',
      'x-slack-request-timestamp': ts,
      'x-slack-signature': valid ? `v0=${signature}` : 'v0=invalid',
    },
    body: raw,
  })
  return res.status
}

const until = async (look) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const found = await look()
    if (found) return found
    await delay(25)
  }
  assert.fail('Timed out waiting for Slack dispatch')
}

const findReply = (text, channel, thread) => calls.find((call) =>
  call.body.channel === channel && call.body.thread_ts === thread && call.body.text?.includes(text))

const event = (event) => ({ type: 'event_callback', team_id: teamId, api_app_id: appId, event })
const mention = (ts, user = person, thread_ts) => event({
  type: 'app_mention', user, channel: channelId, ts, thread_ts, text: '<@U9999> Add a regression test',
})

const makeUser = async (slackUserId) => {
  const user = await prisma.user.create({
    data: { clerkId: `fixture-${slackUserId}`, email: `${slackUserId}@example.test`, emailVerified: true, clerkUpdatedAt: new Date() },
  })
  users.push(user.id)
  const environment = await prisma.environment.create({
    data: { userId: user.id, name: 'My environment', repos: [{ fullName: 'example/test', baseBranch: 'main' }] },
  })
  const agent = await prisma.providerCredential.create({
    data: { userId: user.id, kind: 'AGENT', provider: 'claude-code', label: 'Test agent', secret: 'fixture', hint: 'fixture' },
  })
  const sandbox = await prisma.providerCredential.create({
    data: { userId: user.id, kind: 'SANDBOX', provider: 'beam', label: 'Test sandbox', secret: 'fixture', hint: 'fixture' },
  })
  await prisma.slackIdentityLink.create({
    data: { installationId, slackTeamId: teamId, slackUserId, userId: user.id, defaultEnvironmentId: environment.id },
  })
  return { user, agent, sandbox, environment }
}

try {
  await prisma.slackInstallation.create({
    data: {
      id: installationId, slackTeamId: teamId, appId, botUserId: 'U9999', dmEnabled: true,
      grantedScopes: [...SLACK_REQUIRED_BOT_SCOPES],
      secret: encryptSlackBotCredential(installationId, teamId, {
        botToken: 'fixture-token', teamId, scope: SLACK_REQUIRED_BOT_SCOPES.join(' '), tokenType: 'bot',
      }),
      channelRules: { create: { slackChannelId: channelId, enabled: true, allowSteering: true } },
    },
  })
  const owner = await makeUser(person)
  await makeUser(otherPerson)

  globalThis.fetch = async (url, options) => {
    const endpoint = new URL(String(url))
    assert.equal(endpoint.hostname, 'slack.com', 'test must never reach GitHub or a sandbox provider')
    const name = endpoint.pathname.split('/').at(-1)
    const body = options?.body ? JSON.parse(options.body) : {}
    calls.push({ name, body })
    if (name === 'conversations.info') {
      return Response.json({ ok: true, channel: { id: endpoint.searchParams.get('channel'), is_member: true } })
    }
    if (name === 'views.open') return Response.json({ ok: true, view: { id: `V${calls.length}` } })
    return Response.json({ ok: true })
  }

  const mentionTs = '1771111111.000001'
  assert.equal(await post('events', mention(mentionTs), false), 401)
  assert.deepEqual(await Promise.all([post('events', mention(mentionTs)), post('events', mention(mentionTs))]), [200, 200])
  await until(() => findReply('Connect GitHub first', channelId, mentionTs))
  assert.equal(await prisma.slackTaskRequest.count({ where: { installationId, requestKey: `message:${channelId}:${mentionTs}` } }), 1)
  assert.equal(await prisma.slackTaskBinding.count({ where: { installationId } }), 0)
  assert.equal(await prisma.sandbox.count({ where: { userId: owner.user.id } }), 0)

  const dmTs = '1771111111.000002'
  assert.equal(await post('events', event({ type: 'message', channel_type: 'im', channel: dmId, user: person, ts: dmTs, text: 'Run a test' })), 200)
  assert.equal((await until(() => findReply('Connect GitHub first', dmId, dmTs))).name, 'chat.postMessage')

  const shortcutTs = '1771111111.000003'
  const rootTs = '1771111111.000004'
  const shortcut = {
    type: 'message_action', callback_id: 'ask_lunal', team: { id: teamId }, api_app_id: appId,
    channel: { id: channelId }, user: { id: person }, trigger_id: 'test-trigger',
    message: { ts: shortcutTs, thread_ts: rootTs, text: 'A selected bug report' },
  }
  assert.equal(await post('interactions', shortcut, false), 401)
  assert.equal(await post('interactions', shortcut), 200)
  const modal = (await until(() => calls.find(({ name, body }) => name === 'views.update' && body.view.submit))).body.view
  assert.match(JSON.stringify(modal), /A selected bug report/)
  assert.equal(await prisma.task.count({ where: { userId: owner.user.id } }), 0)
  const submit = {
    type: 'view_submission', team: { id: teamId }, api_app_id: appId, user: { id: person },
    view: {
      callback_id: modal.callback_id, private_metadata: modal.private_metadata,
      state: { values: { prompt: { value: { value: 'Add a regression test' } },
        environment: { value: { selected_option: { value: '0' } } },
        agent: { value: { selected_option: { value: '0' } } } } },
    },
  }
  assert.equal(await post('interactions', submit), 200)
  await until(() => findReply('Connect GitHub first', channelId, rootTs))
  assert.equal(await post('interactions', submit), 200)
  assert.equal(calls.filter(({ body }) => body.thread_ts === rootTs && body.text?.includes('Connect GitHub first')).length, 1)

  const chooserTs = '1771111111.000007'
  await prisma.slackIdentityLink.update({
    where: { slackTeamId_slackUserId: { slackTeamId: teamId, slackUserId: person } },
    data: { defaultEnvironmentId: null },
  })
  assert.equal(await post('events', mention(chooserTs)), 200)
  const picker = await until(() => findReply('Choose an environment', channelId, chooserTs))
  const pendingId = picker.body.blocks.find(({ type }) => type === 'actions').elements[0].value
  assert.equal(await post('interactions', {
    type: 'block_actions', team: { id: teamId }, user: { id: person }, api_app_id: appId,
    trigger_id: 'picker-trigger', actions: [{ action_id: 'lunal_choose_route', value: pendingId }],
  }), 200)
  await until(() => calls.find(({ name, body }) => name === 'views.update' && body.view.private_metadata === pendingId))
  await prisma.slackInstallation.update({ where: { id: installationId }, data: { policyVersion: { increment: 1 } } })
  assert.equal(await post('interactions', { ...submit, view: { ...submit.view, private_metadata: pendingId } }), 200)
  await until(() => findReply('workspace policy changed', channelId, chooserTs))
  assert.equal(await prisma.task.count({ where: { userId: owner.user.id } }), 0)

  // Existing bound chat. Archive the fixture to prevent any agent or sandbox calls.
  const task = await prisma.task.create({ data: {
    userId: owner.user.id, repoFullName: 'example/test', title: 'Test binding', archivedAt: new Date(),
    sandboxCredentialId: owner.sandbox.id, agentCredentialId: owner.agent.id,
    chats: { create: { number: 0 } },
  }, include: { chats: true } })
  const data = { installationId, channelId, threadTs: rootTs, ownerId: owner.user.id, taskId: task.id, chatId: task.chats[0].id }
  const bindings = await Promise.all([
    prisma.slackTaskBinding.createMany({ data, skipDuplicates: true }),
    prisma.slackTaskBinding.createMany({ data: { ...data, taskId: `other-${task.id}` }, skipDuplicates: true }),
  ])
  assert.equal(bindings.reduce((sum, result) => sum + result.count, 0), 1)
  await prisma.slackTaskBinding.update({
    where: { installationId_channelId_threadTs: { installationId, channelId, threadTs: rootTs } },
    data: { taskId: task.id },
  })
  assert.equal(await post('events', mention('1771111111.000005', otherPerson, rootTs)), 200)
  await until(() => findReply('another Lunal task owner', channelId, rootTs))
  assert.equal(await post('events', mention('1771111111.000006', person, rootTs)), 200)
  await until(() => findReply('Unarchive this task', channelId, rootTs))
  assert.equal(await prisma.taskMessage.count({ where: { taskId: task.id } }), 0)

  console.log('PASS: signed Slack ingress, modal routing, duplicate delivery, preflight denial, and thread ownership')
} finally {
  globalThis.fetch = origFetch
  await new Promise((resolve) => server.close(resolve))
  await prisma.slackInstallation.deleteMany({ where: { id: installationId } })
  await prisma.user.deleteMany({ where: { id: { in: users } } })
  await prisma.$disconnect()
}
