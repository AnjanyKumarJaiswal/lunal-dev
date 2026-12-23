import { describe, expect, it } from 'vitest'
import { normalizeSlackShortcut, normalizeSlackTaskEvent, parseSlackTaskInteraction } from '../src/lib/slack-task-input.js'
import { resolveSlackDefaults, selectSlackRoute } from '../src/services/slack-task-routing.js'

const choices = {
  environments: [{ id: 'personal', name: 'Personal' }, { id: 'channel', name: 'Channel' }],
  agents: [{ id: 'owned-agent', label: 'My agent', models: [{ id: 'model', label: 'Model', efforts: ['low'] }], efforts: ['low'] }],
}
const message = { user: 'U1234', channel: 'C1234', ts: '1711111111.000002', thread_ts: '1711111111.000001', text: '<@U9999> Add a test' }
const envelope = { type: 'event_callback', team_id: 'T1234', api_app_id: 'A1234' }

describe('Slack task input', () => {
  it('keeps message and thread timestamps distinct for mentions and DMs', () => {
    expect(normalizeSlackTaskEvent({ ...envelope, event: { ...message, type: 'app_mention' } })).toMatchObject({
      userId: message.user, sourceTs: message.ts, rootTs: message.thread_ts, source: 'mention',
    })
    expect(normalizeSlackTaskEvent({ ...envelope, event: { ...message, type: 'message', channel_type: 'im', channel: 'D1234' } })).toMatchObject({
      rootTs: message.thread_ts, isDm: true,
    })
  })

  it('ignores ordinary channel messages, bots, edits and shared channels', () => {
    for (const event of [
      { ...message, type: 'message', channel_type: 'channel' },
      { ...message, type: 'app_mention', bot_id: 'B9999' },
      { ...message, type: 'app_mention', subtype: 'message_changed' },
      { ...message, type: 'app_mention', subtype: 'message_deleted' },
    ]) expect(normalizeSlackTaskEvent({ ...envelope, event })).toBeNull()
    expect(normalizeSlackTaskEvent({ ...envelope, is_ext_shared_channel: true, event: { ...message, type: 'app_mention' } })).toBeNull()
  })

  it('uses the shortcut actor rather than the selected message author', () => {
    const interaction = parseSlackTaskInteraction({
      type: 'message_action', callback_id: 'ask_lunal', team: { id: 'T1234' }, user: { id: 'U5678' },
      trigger_id: 'trigger', channel: { id: 'C1234' }, message,
    })
    expect(interaction?.type).toBe('message_action')
    if (interaction?.type !== 'message_action') throw Error('Expected shortcut payload')
    expect(normalizeSlackShortcut(interaction)).toMatchObject({
      userId: 'U5678', rootTs: message.thread_ts, sourceTs: message.ts,
    })
    expect(parseSlackTaskInteraction({ ...interaction, user: { id: 'U5678', team_id: 'T9999' } })).toBeNull()
  })
})

describe('Slack task routing', () => {
  it('prefers explicit selections and otherwise uses the provided default', () => {
    expect(selectSlackRoute(choices, { environmentId: 'channel' }, { environmentId: 'personal' })).toMatchObject({
      kind: 'ready', environmentId: 'personal', agentCredentialId: 'owned-agent', model: 'model',
    })
    expect(selectSlackRoute(choices, { environmentId: 'channel' })).toMatchObject({ kind: 'ready', environmentId: 'channel' })
  })

  it('drops inaccessible saved defaults without mixing presets or losing the personal environment', () => {
    const workspace = { defaultAgentCredentialId: 'owned-agent', defaultModel: 'model', defaultEffort: 'low' }
    const channel = { defaultEnvironmentId: 'private-env', defaultAgentCredentialId: 'private-agent', defaultModel: 'other', defaultEffort: 'high' }
    expect(resolveSlackDefaults(choices, channel, workspace, 'personal')).toEqual({
      environmentId: 'personal', agentCredentialId: 'owned-agent', model: 'model', effort: 'low',
    })
    expect(resolveSlackDefaults(choices, { ...channel, defaultAgentCredentialId: 'owned-agent', defaultModel: null, defaultEffort: null }, workspace, 'personal')).toEqual({
      environmentId: 'personal', agentCredentialId: 'owned-agent', model: undefined, effort: undefined,
    })
  })

  it('asks before using inaccessible, missing, incompatible or ambiguous defaults', () => {
    for (const defaults of [
      { environmentId: 'other-users-environment' },
      { environmentId: 'channel', agentCredentialId: 'other-users-key' },
      { environmentId: 'channel', model: 'other-model' },
      { environmentId: 'channel', effort: 'high' },
      {},
    ]) expect(selectSlackRoute(choices, defaults).kind).toBe('choose')
    expect(selectSlackRoute({ ...choices, agents: [...choices.agents, { ...choices.agents[0]!, id: 'second' }] }, { environmentId: 'personal' }).kind).toBe('choose')
    expect(selectSlackRoute({ ...choices, agents: [] }, { environmentId: 'personal' }).kind).toBe('blocked')
  })
})
