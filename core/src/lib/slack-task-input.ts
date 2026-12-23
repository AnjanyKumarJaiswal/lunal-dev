import { z } from 'zod'

const id = z.string().regex(/^[A-Z][A-Z0-9]{1,63}$/)
const ts = z.string().regex(/^\d{1,16}\.\d{1,16}$/)
const message = z.object({
  ts,
  thread_ts: ts.optional(),
  text: z.string().max(40_000).default(''),
  bot_id: z.string().optional(),
  subtype: z.string().optional(),
})

export const slackTaskInput = z.object({
  teamId: id,
  appId: id.optional(),
  channelId: id,
  userId: id,
  sourceTs: ts,
  rootTs: ts,
  source: z.enum(['mention', 'dm', 'shortcut']),
  text: z.string().max(40_000),
  isDm: z.boolean(),
})

export type SlackTaskInput = z.infer<typeof slackTaskInput>

// Slack escape sequences are decoded once. Unwrap links before decoding so
// literal angle brackets never become Slack markup on a second pass.
export const slackPlainText = (text: string) => text
  .replace(/<((?:https?:\/\/|mailto:)[^<>|]+)(?:\|([^<>]+))?>/g, (_match, url: string, label?: string) =>
    label && label !== url ? `${label} (${url})` : url)
  .replaceAll('&lt;', '<')
  .replaceAll('&gt;', '>')
  .replaceAll('&amp;', '&')

export const slackEventPrompt = (text: string, botUserId: string | null) =>
  slackPlainText(botUserId ? text.replaceAll(`<@${botUserId}>`, '') : text).trim()

const taskEvent = z.object({
  type: z.literal('event_callback'),
  team_id: id,
  api_app_id: id,
  is_ext_shared_channel: z.boolean().optional(),
  event: message.extend({
    type: z.enum(['app_mention', 'message']),
    channel: id,
    user: id,
    channel_type: z.string().optional(),
    app_id: z.string().optional(),
  }),
})

export const normalizeSlackTaskEvent = (payload: unknown): SlackTaskInput | null => {
  const result = taskEvent.safeParse(payload)
  if (!result.success) return null
  const { event, team_id, api_app_id, is_ext_shared_channel } = result.data
  if (is_ext_shared_channel || event.bot_id || event.app_id || (event.subtype && event.subtype !== 'file_share')) return null
  const isDm = event.type === 'message' && event.channel_type === 'im' && event.channel.startsWith('D')
  if (!isDm && (event.type !== 'app_mention' || !/^[CG]/.test(event.channel))) return null

  return {
    teamId: team_id,
    appId: api_app_id,
    channelId: event.channel,
    userId: event.user,
    sourceTs: event.ts,
    rootTs: event.thread_ts ?? event.ts,
    source: isDm ? 'dm' : 'mention',
    text: event.text,
    isDm,
  }
}

const interaction = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('message_action'),
    callback_id: z.literal('ask_lunal'),
    team: z.object({ id }),
    api_app_id: id.optional(),
    user: z.object({ id, team_id: id.optional() }),
    channel: z.object({ id }),
    trigger_id: z.string().min(1).max(256),
    message,
  }),
  z.object({
    type: z.literal('block_actions'),
    team: z.object({ id }),
    api_app_id: id.optional(),
    user: z.object({ id, team_id: id.optional() }),
    trigger_id: z.string().min(1).max(256),
    actions: z.tuple([z.object({ action_id: z.literal('lunal_choose_route'), value: z.string().uuid() })]),
  }),
  z.object({
    type: z.literal('view_submission'),
    team: z.object({ id }),
    api_app_id: id.optional(),
    user: z.object({ id, team_id: id.optional() }),
    view: z.object({
      callback_id: z.literal('lunal_start_task'),
      private_metadata: z.string().uuid(),
      state: z.object({ values: z.record(z.string(), z.record(z.string(), z.object({
        value: z.string().nullish(),
        selected_option: z.object({ value: z.string() }).nullish(),
      }))) }),
    }),
  }),
])

export const parseSlackTaskInteraction = (payload: unknown) => {
  const result = interaction.safeParse(payload)
  if (!result.success) return null
  const input = result.data
  return input.user.team_id && input.user.team_id !== input.team.id ? null : input
}

export const normalizeSlackShortcut = (
  input: Extract<NonNullable<ReturnType<typeof parseSlackTaskInteraction>>, { type: 'message_action' }>,
): SlackTaskInput | null => {
  if (!/^[CGD]/.test(input.channel.id)) return null
  return {
    teamId: input.team.id,
    appId: input.api_app_id,
    userId: input.user.id,
    channelId: input.channel.id,
    sourceTs: input.message.ts,
    rootTs: input.message.thread_ts ?? input.message.ts,
    text: slackPlainText(input.message.text),
    isDm: input.channel.id.startsWith('D'),
    source: 'shortcut',
  }
}
