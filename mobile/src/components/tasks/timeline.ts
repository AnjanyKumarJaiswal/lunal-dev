import { finalReply, type RunState, type Step, type TodoItem, type Usage } from '@lunal/shared'
import type { AgentStep, TaskMessage } from '@/hooks/useTasks'
import type { AttachmentInfo } from '@/lib/attachments'

/*
 * A chat as a flat list of rows, for FlashList: a message, a paragraph of the
 * agent's, one command it ran… Web draws a run as one tree; on a phone a long
 * run would be one enormous item, so each piece is a row of its own and only
 * those on screen exist. A row's fields are the pieces themselves (a step, a
 * text), which stay the same object until they change, so a row is drawn again
 * only when what it shows did (see TimelineRow).
 */

export type WorkStep = Exclude<Step, { kind: 'reply' | 'thought' | 'todo' | 'steer' }>
export type OldStep = Extract<AgentStep, { type: 'tool' }>

/** A message sent to steer a running chat, until its run shows it. `sent` once the server has it. */
export interface PendingSteer {
  id: string
  text: string
  files: AttachmentInfo[]
  sent?: boolean
}

type Base = {
  key: string
  /** The space above it. */
  top: number
}
export type Row = Base &
  (
    | { type: 'user'; id: string; text: string; files: AttachmentInfo[] | undefined; at: string }
    /** Over a reply: how long it took or has taken, and the fold its work is behind. */
    | {
        type: 'head'
        id: string
        since: number
        state: 'running' | 'done' | 'failed' | 'stopped'
        tookMs: number | null
        steps: number
        open: boolean
        phase: string | null
      }
    | { type: 'skeleton' }
    | { type: 'text'; text: string; small: boolean; live: boolean }
    | { type: 'thought'; step: Extract<Step, { kind: 'thought' }> }
    | { type: 'todo'; items: TodoItem[] }
    | { type: 'step'; step: WorkStep; waiting: boolean; first: boolean; last: boolean }
    | { type: 'oldstep'; step: OldStep; live: boolean; first: boolean; last: boolean }
    | { type: 'steer'; text: string; files: AttachmentInfo[] | undefined; note: string | undefined }
    | { type: 'notice'; level: 'info' | 'warning' | 'error'; text: string }
    | { type: 'error'; text: string }
    | { type: 'dots' }
    | { type: 'foot'; text: string; usage: Usage | undefined }
  )

/** A saved run whose message ended without it hearing (core lost it): settled the way the message was. */
const settled = (run: RunState, message: TaskMessage): RunState =>
  message.status === 'RUNNING' || run.status !== 'running'
    ? run
    : { ...run, status: message.status === 'FAILED' ? 'failed' : 'done', endedAt: run.startedAt + (message.durationMs ?? 0), waiting: [] }

const steerNote = (state: Step['state']) =>
  state === 'running' ? 'Waiting for the agent to take it in' : state === 'ok' ? undefined : 'Didn’t reach the agent'

const WITHIN = 12
const BETWEEN = 30

/** A run's steps as rows; commands, edits and searches in a row share one card. */
const stepRows = (id: string, steps: Step[], waiting: Set<string>, live: boolean): Row[] => {
  const rows: Row[] = []
  steps.forEach((step, i) => {
    const key = `${id}:${step.id}`
    if (step.kind === 'reply') {
      if (step.text.trim())
        rows.push({ key, top: WITHIN, type: 'text', text: step.text, small: !live, live: live && step.state === 'running' })
    } else if (step.kind === 'thought') rows.push({ key, top: WITHIN, type: 'thought', step })
    else if (step.kind === 'todo') rows.push({ key, top: WITHIN, type: 'todo', items: step.items })
    else if (step.kind === 'steer')
      rows.push({ key, top: WITHIN, type: 'steer', text: step.text, files: step.files, note: steerNote(step.state) })
    else {
      const work = (other: Step | undefined) => !!other && !['reply', 'thought', 'todo', 'steer'].includes(other.kind)
      const first = !work(steps[i - 1])
      rows.push({ key, top: first ? WITHIN : 0, type: 'step', step, waiting: waiting.has(step.id), first, last: !work(steps[i + 1]) })
    }
  })
  return rows
}

const runRows = (message: TaskMessage, raw: RunState, open: boolean): Row[] => {
  const run = settled(raw, message)
  const { id } = message
  const live = run.status === 'running'
  const since = Math.min(new Date(message.createdAt).getTime(), run.startedAt)
  const answer = live ? '' : finalReply(run)
  let work = run.steps
  if (!live) {
    const last = run.steps.findLastIndex((step) => step.kind === 'reply' && !!step.text.trim())
    if (last !== -1) work = run.steps.filter((_, i) => i !== last)
  }
  const steps = work.filter((step) => step.kind !== 'reply' && step.kind !== 'steer').length
  const waiting = new Set(run.waiting.flatMap((request) => (request.stepId ? [request.stepId] : [])))

  const rows: Row[] = [
    {
      key: `${id}:head`,
      top: BETWEEN,
      type: 'head',
      id,
      since,
      state: run.status,
      tookMs: run.endedAt ? run.endedAt - run.startedAt : null,
      steps: live ? 0 : steps,
      open,
      phase: live && !run.steps.length ? 'Thinking' : null,
    },
  ]
  if (live && !run.steps.length) rows.push({ key: `${id}:skeleton`, top: WITHIN, type: 'skeleton' })
  // Once it's done the work folds away; what the user said meanwhile stays out of the fold.
  if (live || open) rows.push(...stepRows(id, work, waiting, live))
  else
    rows.push(
      ...stepRows(
        id,
        work.filter((step) => step.kind === 'steer'),
        waiting,
        live,
      ),
    )
  if (answer) rows.push({ key: `${id}:answer`, top: WITHIN, type: 'text', text: answer, small: false, live: false })
  run.notices
    .filter((notice) => notice.level !== 'info' || live)
    .slice(-3)
    .forEach((notice, i) =>
      rows.push({ key: `${id}:notice-${i}`, top: i ? 4 : WITHIN, type: 'notice', level: notice.level, text: notice.text }),
    )
  const error = message.error || run.error
  if (run.status === 'failed' && error) rows.push({ key: `${id}:error`, top: WITHIN, type: 'error', text: error })
  if (live) rows.push({ key: `${id}:dots`, top: 6, type: 'dots' })
  else if (answer) rows.push({ key: `${id}:foot`, top: 4, type: 'foot', text: answer, usage: run.usage })
  return rows
}

/** A reply from before runs, or one whose agent hasn't started yet. */
const oldRows = (message: TaskMessage, open: boolean): Row[] => {
  const { id } = message
  const live = message.status === 'RUNNING'
  const steps = message.steps ?? []
  const tools = steps.filter((step) => step.type === 'tool').length
  const rows: Row[] = [
    {
      key: `${id}:head`,
      top: BETWEEN,
      type: 'head',
      id,
      since: new Date(message.createdAt).getTime(),
      state: live ? 'running' : message.status === 'FAILED' ? 'failed' : 'done',
      tookMs: message.durationMs,
      steps: live ? 0 : tools,
      open,
      phase: live ? message.phase : null,
    },
  ]
  if (live && !steps.length) rows.push({ key: `${id}:skeleton`, top: WITHIN, type: 'skeleton' })
  if (live || open)
    steps.forEach((step, i) => {
      if (step.type === 'text') rows.push({ key: `${id}:${i}`, top: WITHIN, type: 'text', text: step.text, small: !live, live: false })
      else {
        const first = steps[i - 1]?.type !== 'tool'
        rows.push({ key: `${id}:${i}`, top: first ? WITHIN : 0, type: 'oldstep', step, live, first, last: steps[i + 1]?.type !== 'tool' })
      }
    })
  if (message.content) rows.push({ key: `${id}:answer`, top: WITHIN, type: 'text', text: message.content, small: false, live: false })
  if (message.error) rows.push({ key: `${id}:error`, top: WITHIN, type: 'error', text: message.error })
  if (!live && message.content) rows.push({ key: `${id}:foot`, top: 4, type: 'foot', text: message.content, usage: undefined })
  return rows
}

// A finished message always gives the same rows: kept with it, so a long chat costs nothing while a new reply streams.
const kept = new WeakMap<TaskMessage, { open: boolean; rows: Row[] }>()

const messageRows = (message: TaskMessage, live: RunState | null, open: boolean): Row[] => {
  if (message.role === 'USER')
    return [
      {
        key: message.id,
        top: BETWEEN,
        type: 'user',
        id: message.id,
        text: message.content,
        files: message.attachments,
        at: message.createdAt,
      },
    ]
  const run = live ?? message.run
  if (live || !run) return run ? runRows(message, run, open) : oldRows(message, open)
  return runRows(message, run, open)
}

export const timelineRows = (
  messages: TaskMessage[],
  live: { messageId: string; run: RunState } | null,
  open: ReadonlySet<string>,
  steers: PendingSteer[],
): Row[] => {
  const rows: Row[] = []
  for (const message of messages) {
    const opened = open.has(message.id)
    const run = live?.messageId === message.id ? live.run : null
    const known = run ? undefined : kept.get(message)
    if (known?.open === opened) rows.push(...known.rows)
    else {
      const made = messageRows(message, run, opened)
      if (!run) kept.set(message, { open: opened, rows: made })
      rows.push(...made)
    }
  }
  steers.forEach((steer, i) =>
    rows.push({
      key: `steer-${steer.id}`,
      top: i ? 8 : WITHIN,
      type: 'steer',
      text: steer.text,
      files: steer.files,
      note: steer.sent ? 'Goes to the agent once it starts' : 'Sending…',
    }),
  )
  return rows
}
