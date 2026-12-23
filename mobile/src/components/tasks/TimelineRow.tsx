import { useRecyclingState } from '@shopify/flash-list'
import type { TodoItem, Usage } from '@lunal/shared'
import * as Clipboard from 'expo-clipboard'
import { memo, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { BouncingDots, LiveText, SkeletonLines } from '@/components/Motion'
import { SentAttachments } from '@/components/tasks/Attachments'
import { describeOldStep, describeStep, type Glyph, isExpandable } from '@/components/tasks/describeStep'
import { DiffLines } from '@/components/tasks/DiffLines'
import { Markdown, TaskContext } from '@/components/tasks/Markdown'
import type { Row, WorkStep } from '@/components/tasks/timeline'
import { Text } from '@/components/Text'
import { haptics } from '@/lib/feedback'
import { monoFont, useColors } from '@/lib/theme'
import { duration, sentAt } from '@/lib/time'

type Of<T extends Row['type']> = Extract<Row, { type: T }>

const same = (a: { row: Row; onToggle: unknown }, b: { row: Row; onToggle: unknown }) => {
  if (a.onToggle !== b.onToggle) return false
  if (a.row === b.row) return true
  const x = a.row as Record<string, unknown>
  const y = b.row as Record<string, unknown>
  return Object.keys(x).length === Object.keys(y).length && Object.keys(x).every((key) => x[key] === y[key])
}

/** One row of the chat. Drawn again only when something in the row itself changed. */
export const TimelineRow = memo(function TimelineRow({ row, onToggle }: { row: Row; onToggle: (messageId: string) => void }) {
  return <View style={{ paddingTop: row.top }}>{body(row, onToggle)}</View>
}, same)

const body = (row: Row, onToggle: (messageId: string) => void): ReactNode => {
  switch (row.type) {
    case 'user':
      return <UserMessage row={row} />
    case 'head':
      return <Head row={row} onToggle={onToggle} />
    case 'skeleton':
      return <SkeletonLines />
    case 'text':
      return row.live ? <StreamText key={row.key} text={row.text} /> : <Markdown text={row.text} small={row.small} />
    case 'thought':
      return <Thought row={row} />
    case 'todo':
      return <Todo items={row.items} />
    case 'step':
      return <StepView row={row} />
    case 'oldstep':
      return <OldStepView row={row} />
    case 'steer':
      return <Steer row={row} />
    case 'notice':
      return <Notice row={row} />
    case 'error':
      return <ErrorNote text={row.text} />
    case 'dots':
      return <BouncingDots />
    case 'foot':
      return <Foot text={row.text} usage={row.usage} />
  }
}

const LONG_LINES = 12
const LONG_CHARS = 1200

function Bubble({ text, small, lines }: { text: string; small?: boolean; lines?: number }) {
  const c = useColors()
  return (
    <View style={[styles.bubble, small && styles.smallBubble, { backgroundColor: c.brandSoft, borderColor: c.brandEdge }]}>
      <Text selectable numberOfLines={lines} style={[small ? styles.smallBubbleText : styles.bubbleText, { color: c.foreground }]}>
        {text}
      </Text>
    </View>
  )
}

/** What the user sent. A long paste folds; tap Copy, or hold the text to select it. */
function UserMessage({ row }: { row: Of<'user'> }) {
  const c = useColors()
  const task = useContext(TaskContext)
  const long = row.text.length > LONG_CHARS || row.text.split('\n').length > LONG_LINES
  const [open, setOpen] = useRecyclingState(false, [row.key])
  return (
    <View style={styles.right}>
      <SentAttachments taskId={task?.taskId ?? ''} files={row.files} />
      {row.text ? <Bubble text={row.text} lines={long && !open ? LONG_LINES : undefined} /> : null}
      <View style={styles.meta}>
        {long && (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setOpen(!open)}>
            <Text style={[styles.metaText, { color: c.fgMuted }]}>{open ? 'Show less' : 'Show more'}</Text>
          </Pressable>
        )}
        <Text style={[styles.metaText, { color: c.fgFaint }]}>{sentAt(row.at)}</Text>
        <Copy text={row.text} label="Copy message" />
      </View>
    </View>
  )
}

/** A message the user sent while the agent worked, where the agent took it in. */
function Steer({ row }: { row: Of<'steer'> }) {
  const c = useColors()
  const task = useContext(TaskContext)
  return (
    <View style={styles.right}>
      <SentAttachments taskId={task?.taskId ?? ''} files={row.files} small />
      {row.text ? <Bubble text={row.text} small /> : null}
      {row.note ? <Text style={[styles.metaText, { color: c.fgFaint, paddingHorizontal: 4 }]}>{row.note}</Text> : null}
    </View>
  )
}

/** Seconds since `from`, ticking on its own so nothing else is drawn again. */
function Elapsed({ from }: { from: number }) {
  const c = useColors()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <Text style={[styles.headText, { color: c.fgSubtle }]}>{duration(now - from)}</Text>
}

const RESULT = { running: 'Working', done: 'Worked', failed: 'Failed', stopped: 'Stopped' } as const

function Head({ row, onToggle }: { row: Of<'head'>; onToggle: (messageId: string) => void }) {
  const c = useColors()
  const foldable = row.steps > 0
  return (
    <View style={styles.head}>
      {row.state === 'running' ? (
        <>
          <Elapsed from={row.since} />
          {row.phase ? (
            <LiveText on style={[styles.headText, styles.medium, { color: c.fgMuted }]}>
              {row.phase}
            </LiveText>
          ) : null}
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: row.open }}
          accessibilityHint={foldable ? 'Shows what the agent did' : undefined}
          disabled={!foldable}
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          onPress={() => onToggle(row.id)}
          style={({ pressed }) => [styles.headButton, pressed && { opacity: 0.6 }]}
        >
          {foldable && (
            <Icon
              ios={row.open ? 'chevron.down' : 'chevron.right'}
              md={row.open ? 'expand_more' : 'chevron_right'}
              size={12}
              color={c.fgSubtle}
            />
          )}
          <Text style={[styles.headText, styles.medium, { color: c.fgSubtle }]}>
            <Text style={row.state === 'failed' ? { color: c.danger } : undefined}>{RESULT[row.state]}</Text>
            {row.tookMs !== null ? ` for ${duration(row.tookMs)}` : ''}
            {foldable ? ` · ${row.steps} ${row.steps === 1 ? 'step' : 'steps'}` : ''}
          </Text>
        </Pressable>
      )}
      <View style={[styles.rule, { backgroundColor: c.border }]} />
    </View>
  )
}

/**
 * Streamed text shown at a steady pace, as if typed, instead of in the lumps the
 * model sends: faster the further it's behind. About 30 times a second, which
 * reads as smooth and leaves the phone room to scroll.
 */
const FRAME_MS = 32
function StreamText({ text }: { text: string }) {
  const [shown, setShown] = useState(text.length)
  const at = useRef(text.length)
  const target = useRef(text.length)
  useEffect(() => {
    target.current = text.length
    const behind = text.length - at.current
    // Cut short, far behind, or away: all at once.
    if (behind < 0 || behind > 600 || AppState.currentState !== 'active') {
      at.current = text.length
      setShown(text.length)
      return
    }
    if (!behind) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const elapsed = now - last
      if (elapsed >= FRAME_MS) {
        last = now
        const left = target.current - at.current
        if (left <= 0) return
        at.current = Math.min(
          target.current,
          at.current + Math.max(1, Math.round((Math.max(60, left * 5) * Math.min(100, elapsed)) / 1000)),
        )
        setShown(at.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text])
  return <Markdown text={shown >= text.length ? text : text.slice(0, shown)} />
}

function Thought({ row }: { row: Of<'thought'> }) {
  const c = useColors()
  const { step } = row
  const [open, setOpen] = useRecyclingState(false, [row.key])
  const running = step.state === 'running'
  const text = step.text.trim()
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        disabled={!text}
        hitSlop={10}
        onPress={() => setOpen(!open)}
        style={styles.headButton}
      >
        <LiveText on={running} style={[styles.headText, styles.medium, { color: c.fgSubtle }]}>
          {running ? 'Thinking' : step.endedAt ? `Thought for ${duration(step.endedAt - step.startedAt)}` : 'Thought'}
        </LiveText>
        {text ? (
          <Icon ios={open ? 'chevron.down' : 'chevron.right'} md={open ? 'expand_more' : 'chevron_right'} size={11} color={c.fgFaint} />
        ) : null}
      </Pressable>
      {open && text ? (
        <View style={[styles.thought, { borderLeftColor: c.border }]}>
          <Markdown text={text} small />
        </View>
      ) : null}
    </View>
  )
}

function Todo({ items }: { items: TodoItem[] }) {
  const c = useColors()
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.todoHead}>
        <Text style={[styles.metaText, styles.medium, { color: c.fgSubtle }]}>Plan</Text>
        <Text style={[styles.metaText, { color: c.fgSubtle }]}>
          {items.filter((item) => item.state === 'done').length}/{items.length}
        </Text>
      </View>
      {items.map((item, i) => (
        <View key={i} style={styles.todo} accessibilityState={{ checked: item.state === 'done' }}>
          <View
            style={[
              styles.todoMark,
              { borderColor: item.state === 'active' ? c.info : c.borderStrong },
              item.state === 'done' && { backgroundColor: c.success, borderColor: c.success },
            ]}
          >
            {item.state === 'done' ? (
              <Icon ios="checkmark" md="check" size={9} color={c.background} />
            ) : item.state === 'active' ? (
              <View style={[styles.todoDot, { backgroundColor: c.info }]} />
            ) : null}
          </View>
          <Text
            style={[
              styles.todoText,
              { color: item.state === 'done' ? c.fgSubtle : c.foreground },
              item.state === 'done' && { textDecorationLine: 'line-through' },
              item.state === 'active' && styles.medium,
            ]}
          >
            {item.text}
          </Text>
        </View>
      ))}
    </View>
  )
}

/** The edges of a step's row: together, a run of steps looks like one card. */
const useCardEdges = (first: boolean, last: boolean) => {
  const c = useColors()
  return [styles.step, { backgroundColor: c.surface, borderColor: c.border }, first && styles.stepFirst, last && styles.stepLast]
}

/** Characters of output shown under a step. */
const MAX_OUTPUT = 12_000

const json = (value: unknown) => {
  try {
    return JSON.stringify(value, null, 2).slice(0, 4000)
  } catch {
    return ''
  }
}

function Output({ text }: { text: string }) {
  const c = useColors()
  // The end matters most, and a phone can't lay out tens of thousands of lines at once.
  const shown = text.length > MAX_OUTPUT ? `…\n${text.slice(-MAX_OUTPUT)}` : text
  return (
    <ScrollView nestedScrollEnabled style={styles.output} contentContainerStyle={styles.outputInner}>
      <Text selectable style={[styles.mono, { color: c.fgMuted }]}>
        {shown.trimEnd()}
      </Text>
    </ScrollView>
  )
}

function Details({ step }: { step: WorkStep }) {
  const c = useColors()
  switch (step.kind) {
    case 'shell':
      return <Output text={`$ ${step.command}${step.output ? `\n\n${step.output}` : ''}`} />
    case 'edit':
      return (
        <View>
          {step.changes.map((change) => (
            <View key={`${change.op}:${change.path}`}>
              <Text numberOfLines={1} ellipsizeMode="head" style={[styles.mono, styles.path, { color: c.fgMuted }]}>
                {change.from ? `${change.from} → ${change.path}` : change.path}
              </Text>
              {change.diff ? <DiffLines diff={change.diff} limit={200} /> : null}
            </View>
          ))}
        </View>
      )
    case 'read':
      return step.paths.length > 1 ? <Output text={step.paths.join('\n')} /> : null
    case 'delegate':
      return <Output text={[step.task, step.output].filter(Boolean).join('\n\n')} />
    case 'tool': {
      const text = [step.input === undefined ? '' : json(step.input), step.output].filter((part) => part && part !== '{}').join('\n\n')
      return text ? <Output text={text} /> : null
    }
    default:
      return null
  }
}

function StepLine({
  glyph,
  verb,
  subject,
  running,
  children,
  onPress,
  open,
}: {
  glyph: Glyph
  verb: string
  subject: string
  running: boolean
  children?: ReactNode
  onPress?: () => void
  open?: boolean
}) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${verb} ${subject}`}
      accessibilityState={onPress ? { expanded: !!open } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.stepLine, pressed && { backgroundColor: c.wash }]}
    >
      <Icon {...glyph} size={14} color={c.fgSubtle} />
      <LiveText on={running} style={[styles.stepVerb, { color: c.fgMuted }]}>
        {verb}
      </LiveText>
      <Text numberOfLines={1} style={[styles.stepSubject, { color: c.fgSubtle }]}>
        {subject.replace(/\s+/g, ' ')}
      </Text>
      {children}
      {onPress && (
        <Icon ios={open ? 'chevron.down' : 'chevron.right'} md={open ? 'expand_more' : 'chevron_right'} size={10} color={c.fgFaint} />
      )}
    </Pressable>
  )
}

/** One thing the agent did: a command, an edit, a search… Opens on its output or diff. */
function StepView({ row }: { row: Of<'step'> }) {
  const c = useColors()
  const { step } = row
  const [open, setOpen] = useRecyclingState(false, [row.key])
  const { verb, subject, glyph } = describeStep(step)
  const running = step.state === 'running'
  const took = step.endedAt ? step.endedAt - step.startedAt : 0
  const tail = row.waiting ? (
    <Text style={[styles.tail, styles.medium, { color: c.warning }]}>Waiting for you</Text>
  ) : running ? null : step.state === 'refused' ? (
    <Text style={[styles.tail, { color: c.fgFaint }]}>Denied</Text>
  ) : step.kind === 'shell' && step.exitCode ? (
    <Text style={[styles.tail, { color: c.danger }]}>exit {step.exitCode}</Text>
  ) : step.state === 'failed' ? (
    <Icon ios="xmark" md="close" size={12} color={c.danger} />
  ) : step.kind === 'find' && step.hits !== undefined ? (
    <Text style={[styles.tail, { color: c.fgFaint }]}>{step.hits} hits</Text>
  ) : took >= 2000 ? (
    <Text style={[styles.tail, { color: c.fgFaint }]}>{duration(took)}</Text>
  ) : null
  return (
    <View style={useCardEdges(row.first, row.last)}>
      <StepLine
        glyph={glyph}
        verb={verb}
        subject={subject}
        running={running}
        open={open}
        onPress={isExpandable(step) ? () => setOpen(!open) : undefined}
      >
        {tail}
      </StepLine>
      {open ? (
        <View style={[styles.details, { borderTopColor: c.border, backgroundColor: c.wash }]}>
          <Details step={step} />
          {step.error ? (
            <Text selectable style={[styles.stepError, { color: c.danger }]}>
              {step.error}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

function OldStepView({ row }: { row: Of<'oldstep'> }) {
  const c = useColors()
  const [verb, glyph] = describeOldStep(row.step.name)
  return (
    <View style={useCardEdges(row.first, row.last)}>
      <StepLine glyph={glyph} verb={verb} subject={row.step.summary} running={row.live && row.step.status === 'running'}>
        {row.step.status === 'error' ? <Icon ios="xmark" md="close" size={12} color={c.danger} /> : null}
      </StepLine>
    </View>
  )
}

function Notice({ row }: { row: Of<'notice'> }) {
  const c = useColors()
  return (
    <Text style={[styles.metaText, { color: row.level === 'error' ? c.danger : row.level === 'warning' ? c.warning : c.fgSubtle }]}>
      {row.text}
    </Text>
  )
}

function ErrorNote({ text }: { text: string }) {
  const c = useColors()
  return (
    <View accessibilityRole="alert" style={[styles.error, { backgroundColor: c.dangerSoft }]}>
      <Icon ios="exclamationmark.circle" md="error" size={16} color={c.danger} />
      <Text selectable style={[styles.errorText, { color: c.danger }]}>
        {text}
      </Text>
    </View>
  )
}

export function Copy({ text, label }: { text: string; label: string }) {
  const c = useColors()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copied ? 'Copied' : label}
      hitSlop={10}
      onPress={() => {
        void Clipboard.setStringAsync(text)
        haptics.select()
        setCopied(true)
      }}
      style={({ pressed }) => [styles.copy, pressed && { backgroundColor: c.washStrong }]}
    >
      <Icon
        ios={copied ? 'checkmark' : 'doc.on.doc'}
        md={copied ? 'check' : 'content_copy'}
        size={14}
        color={copied ? c.success : c.fgSubtle}
      />
    </Pressable>
  )
}

/** "12.4k" for token counts. */
const tokens = (count: number) =>
  count >= 1_000_000 ? `${(count / 1_000_000).toFixed(1)}M` : count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count)

/** Under a finished reply: Copy, and what the run used. */
function Foot({ text, usage }: { text: string; usage: Usage | undefined }) {
  const c = useColors()
  const parts: string[] = []
  if (usage?.inputTokens || usage?.outputTokens) parts.push(`${tokens(usage.inputTokens)} in · ${tokens(usage.outputTokens)} out`)
  if (usage?.contextTokens && usage.contextLimit)
    parts.push(`${Math.max(1, Math.round((usage.contextTokens / usage.contextLimit) * 100))}% context`)
  if (usage?.costUsd !== undefined) parts.push(`$${usage.costUsd.toFixed(3)}`)
  return (
    <View style={styles.foot}>
      <Copy text={text} label="Copy reply" />
      <Text numberOfLines={1} style={[styles.usage, { color: c.fgFaint }]}>
        {parts.join(' · ')}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  right: { alignItems: 'flex-end', gap: 5, paddingLeft: 44 },
  bubble: {
    maxWidth: '100%',
    borderRadius: 16,
    borderBottomRightRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  smallBubble: { paddingHorizontal: 13, paddingVertical: 7 },
  bubbleText: { fontSize: 15.5, lineHeight: 23 },
  smallBubbleText: { fontSize: 14.5, lineHeight: 21 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metaText: { fontSize: 12.5, fontVariant: ['tabular-nums'] },
  medium: { fontWeight: '500' },
  head: { minHeight: 20, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5 },
  headText: { fontSize: 13, fontVariant: ['tabular-nums'] },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
  thought: { borderLeftWidth: 2, paddingLeft: 12, marginTop: 8 },
  card: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingBottom: 6 },
  todoHead: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 9, paddingBottom: 4 },
  todo: { flexDirection: 'row', gap: 9, paddingHorizontal: 12, paddingVertical: 5 },
  todoMark: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, marginTop: 2, alignItems: 'center', justifyContent: 'center' },
  todoDot: { width: 6, height: 6, borderRadius: 3 },
  todoText: { flex: 1, fontSize: 14, lineHeight: 20 },
  step: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  stepFirst: { borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  stepLast: { borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  stepLine: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  stepVerb: { fontSize: 13.5, fontWeight: '500' },
  stepSubject: { flex: 1, fontFamily: monoFont, fontSize: 12.5 },
  tail: { fontSize: 12, fontVariant: ['tabular-nums'] },
  details: { borderTopWidth: StyleSheet.hairlineWidth },
  output: { maxHeight: 280 },
  outputInner: { paddingHorizontal: 12, paddingVertical: 9 },
  mono: { fontFamily: monoFont, fontSize: 11.5, lineHeight: 17 },
  path: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 4 },
  stepError: { fontSize: 12.5, lineHeight: 18, paddingHorizontal: 12, paddingBottom: 9 },
  error: { flexDirection: 'row', gap: 8, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  errorText: { flex: 1, fontSize: 13.5, lineHeight: 19 },
  copy: { width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: -7 },
  usage: { flex: 1, fontSize: 12, fontVariant: ['tabular-nums'] },
})
