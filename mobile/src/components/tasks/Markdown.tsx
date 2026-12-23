import { Image } from 'expo-image'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { lexer, type Token, type Tokens } from 'marked'
import { createContext, memo, type ReactNode, useContext, useMemo, useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { useTaskFile } from '@/hooks/useTasks'
import { isLocalUrl } from '@/lib/localAddress'
import { type Colors, monoFont, useColors } from '@/lib/theme'

/*
 * Agent replies: markdown drawn with React Native's own views. Raw HTML shows
 * as text. A reply is split into its blocks and each is memoized on its text,
 * so while one streams only its last paragraph is parsed and drawn again.
 */

/** The task a reply belongs to: its pictures are read from the sandbox, its local links open in its browser. */
export const TaskContext = createContext<{ taskId: string; root: string | null | undefined } | null>(null)

/** `small`: the agent's notes between its steps, quieter than its answer. */
type Look = { c: Colors; size: number; line: number; color: string }

const openLink = (href: string, taskId: string | undefined) => {
  if (taskId && isLocalUrl(href)) return router.push({ pathname: '/tasks/[id]/browser', params: { id: taskId, address: href } })
  if (/^https?:/i.test(href)) return void WebBrowser.openBrowserAsync(href)
  if (/^mailto:/i.test(href)) void Linking.openURL(href)
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' }
const plain = (text: string) => (text.includes('&') ? text.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity]!) : text)

/** Words, bold, code, links: everything that flows inside a line. */
function inline(tokens: Token[] | undefined, look: Look, taskId: string | undefined): ReactNode {
  return tokens?.map((token, i) => {
    switch (token.type) {
      case 'strong':
        return (
          <Text key={i} style={{ fontWeight: '600', color: look.c.foreground }}>
            {inline(token.tokens, look, taskId)}
          </Text>
        )
      case 'em':
        return (
          <Text key={i} style={{ fontStyle: 'italic' }}>
            {inline(token.tokens, look, taskId)}
          </Text>
        )
      case 'del':
        return (
          <Text key={i} style={{ textDecorationLine: 'line-through' }}>
            {inline(token.tokens, look, taskId)}
          </Text>
        )
      case 'codespan':
        return (
          <Text
            key={i}
            style={{ fontFamily: monoFont, fontSize: look.size * 0.88, color: look.c.foreground, backgroundColor: look.c.washStrong }}
          >
            {plain(token.text)}
          </Text>
        )
      case 'link':
        return (
          <Text
            key={i}
            accessibilityRole="link"
            onPress={() => openLink(token.href, taskId)}
            style={{ color: look.c.foreground, textDecorationLine: 'underline', textDecorationColor: look.c.borderStrong }}
          >
            {inline(token.tokens, look, taskId)}
          </Text>
        )
      case 'image':
        // One inside a line of text: its name (a picture on its own line is drawn, see Paragraph).
        return <Text key={i}>{token.text || token.href}</Text>
      case 'br':
        return '\n'
      case 'escape':
        return token.text
      default:
        return 'tokens' in token && token.tokens
          ? inline(token.tokens, look, taskId)
          : plain('text' in token ? String(token.text) : token.raw)
    }
  })
}

/** A picture's address as a path relative to the repo, or null if it's outside it. */
const repoPathOf = (src: string, root: string | null | undefined) => {
  let path = src.replace(/^file:\/\//i, '').split(/[?#]/)[0]!
  try {
    path = decodeURI(path)
  } catch {
    // Keep it as written.
  }
  if (path.startsWith('/')) {
    const base = root?.replace(/\/+$/, '')
    if (!base || !path.startsWith(`${base}/`)) return null
    path = path.slice(base.length + 1)
  }
  path = path.replace(/^(\.\/)+/, '')
  return path && !path.split('/').includes('..') ? path : null
}

function Picture({ src, alt }: { src: string; alt: string }) {
  const task = useContext(TaskContext)
  const web = /^(https?:|data:)/i.test(src)
  const path = web ? null : repoPathOf(src, task?.root)
  if (web) return <Shown uri={src} alt={alt} onPress={() => router.push({ pathname: '/image', params: { uri: src, name: alt } })} />
  if (!task || !path) return <Missing label={alt || src} />
  return <SandboxPicture taskId={task.taskId} path={path} alt={alt} />
}

function SandboxPicture({ taskId, path, alt }: { taskId: string; path: string; alt: string }) {
  const c = useColors()
  const file = useTaskFile(taskId, path)
  if (file.isPending) return <View style={[styles.picture, { backgroundColor: c.wash }]} />
  if (file.data?.kind !== 'image' || !file.data.base64) return <Missing label={alt || path} />
  return (
    <Shown
      uri={`data:${file.data.mime ?? 'image/png'};base64,${file.data.base64}`}
      alt={alt || path}
      onPress={() => router.push({ pathname: '/tasks/[id]/file', params: { id: taskId, path } })}
    />
  )
}

function Shown({ uri, alt, onPress }: { uri: string; alt: string; onPress: () => void }) {
  const c = useColors()
  const [ratio, setRatio] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  if (failed) return <Missing label={alt} />
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={alt || 'Picture'} onPress={onPress}>
      <Image
        source={uri}
        contentFit="contain"
        onLoad={(event) => event.source.height > 0 && setRatio(event.source.width / event.source.height)}
        onError={() => setFailed(true)}
        style={[
          styles.picture,
          { backgroundColor: c.wash, borderColor: c.border },
          ratio ? { height: undefined, aspectRatio: Math.max(ratio, 0.6) } : null,
        ]}
      />
    </Pressable>
  )
}

/** In place of a picture that can't be shown: its name, so the reply still reads. */
function Missing({ label }: { label: string }) {
  const c = useColors()
  return (
    <View style={[styles.missing, { backgroundColor: c.wash }]}>
      <Icon ios="photo" md="image" size={14} color={c.fgMuted} />
      <Text numberOfLines={1} style={{ color: c.fgMuted, fontSize: 13, flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  )
}

function Paragraph({
  tokens,
  look,
  taskId,
  strong,
}: {
  tokens: Token[] | undefined
  look: Look
  taskId: string | undefined
  strong?: { size: number }
}) {
  const picture = tokens?.length === 1 && tokens[0]!.type === 'image' ? (tokens[0] as Tokens.Image) : null
  if (picture) return <Picture src={picture.href} alt={picture.text} />
  return (
    <Text
      selectable
      style={
        strong
          ? { fontSize: strong.size, lineHeight: strong.size * 1.35, fontWeight: '600', letterSpacing: -0.2, color: look.c.foreground }
          : { fontSize: look.size, lineHeight: look.line, color: look.color }
      }
    >
      {inline(tokens, look, taskId)}
    </Text>
  )
}

function Block({ token, look, taskId }: { token: Token; look: Look; taskId: string | undefined }): ReactNode {
  const { c } = look
  switch (token.type) {
    case 'space':
    case 'def':
      return null
    case 'heading':
      return (
        <Paragraph
          tokens={token.tokens}
          look={look}
          taskId={taskId}
          strong={{ size: look.size * (token.depth === 1 ? 1.25 : token.depth === 2 ? 1.12 : 1) }}
        />
      )
    case 'code':
      return (
        <View style={[styles.code, { backgroundColor: c.wash, borderColor: c.border }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.codeInner}>
            <Text selectable style={[styles.codeText, { color: c.foreground }]}>
              {token.text}
            </Text>
          </ScrollView>
        </View>
      )
    case 'blockquote':
      return (
        <View style={[styles.quote, { borderLeftColor: c.borderStrong }]}>
          <Blocks tokens={token.tokens ?? []} look={{ ...look, color: c.fgMuted }} taskId={taskId} />
        </View>
      )
    case 'hr':
      return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />
    case 'list': {
      const list = token as Tokens.List
      const first = typeof list.start === 'number' ? list.start : 1
      return (
        <View style={styles.list}>
          {list.items.map((item, i) => (
            <View key={i} style={styles.item}>
              {item.task ? (
                <View
                  style={[
                    styles.box,
                    { borderColor: c.borderStrong },
                    item.checked && { backgroundColor: c.success, borderColor: c.success },
                    { marginTop: (look.line - 15) / 2 },
                  ]}
                >
                  {item.checked ? <Icon ios="checkmark" md="check" size={9} color={c.background} /> : null}
                </View>
              ) : (
                <Text style={[styles.marker, { fontSize: look.size, lineHeight: look.line, color: list.ordered ? c.fgSubtle : c.fgFaint }]}>
                  {list.ordered ? `${first + i}.` : '•'}
                </Text>
              )}
              <View style={styles.itemBody}>
                <Blocks tokens={item.tokens.filter((t) => t.type !== 'checkbox')} look={look} taskId={taskId} gap={6} />
              </View>
            </View>
          ))}
        </View>
      )
    }
    case 'table':
      return <Table table={token as Tokens.Table} look={look} taskId={taskId} />
    case 'text':
      return <Paragraph tokens={token.tokens ?? [token]} look={look} taskId={taskId} />
    case 'paragraph':
      return <Paragraph tokens={token.tokens} look={look} taskId={taskId} />
    default:
      return (
        <Text selectable style={{ fontSize: look.size, lineHeight: look.line, color: look.color }}>
          {token.raw.trim()}
        </Text>
      )
  }
}

/** Columns as wide as their longest cell, within reason; a wide table scrolls sideways. */
function Table({ table, look, taskId }: { table: Tokens.Table; look: Look; taskId: string | undefined }) {
  const { c } = look
  const widths = table.header.map((head, col) => {
    const longest = Math.max(head.text.length, ...table.rows.map((row) => row[col]?.text.length ?? 0))
    return Math.min(240, Math.max(64, longest * 7.4 + 26))
  })
  const row = (cells: Tokens.TableCell[], key: number, head: boolean) => (
    <View
      key={key}
      style={[styles.tableRow, head ? { backgroundColor: c.wash } : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}
    >
      {cells.map((cell, col) => (
        <View
          key={col}
          style={[styles.cell, { width: widths[col] }, col > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border }]}
        >
          <Text
            selectable
            style={{
              fontSize: 13.5,
              lineHeight: 19,
              textAlign: cell.align ?? 'left',
              color: head ? c.foreground : look.color,
              fontWeight: head ? '500' : '400',
            }}
          >
            {inline(cell.tokens, { ...look, size: 13.5 }, taskId)}
          </Text>
        </View>
      ))}
    </View>
  )
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={[styles.table, { borderColor: c.border }]}>
        {row(table.header, -1, true)}
        {table.rows.map((cells, i) => row(cells, i, false))}
      </View>
    </ScrollView>
  )
}

const Blocks = ({ tokens, look, taskId, gap = 11 }: { tokens: Token[]; look: Look; taskId: string | undefined; gap?: number }) => (
  <View style={{ gap }}>
    {tokens.map((token, i) =>
      token.type === 'space' || token.type === 'def' ? null : <Block key={i} token={token} look={look} taskId={taskId} />,
    )}
  </View>
)

const useLook = (small: boolean | undefined): Look => {
  const c = useColors()
  return small ? { c, size: 14, line: 21, color: c.fgMuted } : { c, size: 15.5, line: 24, color: c.text }
}

/** One part of a longer text: parsed again only when its own text changes. */
const MarkdownPart = memo(function MarkdownPart({ text, small }: { text: string; small?: boolean }) {
  const task = useContext(TaskContext)
  const look = useLook(small)
  const tokens = useMemo(() => lexer(text), [text])
  return <Blocks tokens={tokens} look={look} taskId={task?.taskId} />
})

/** Splits markdown into its top-level blocks (at blank lines outside code fences), as web does. */
export const blocksOf = (text: string) => {
  const blocks: string[] = []
  let current: string[] = []
  let fence: string | null = null
  for (const line of text.split('\n')) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker && (!fence || marker.startsWith(fence))) fence = fence ? null : marker
    if (!fence && line.trim() === '' && current.length) {
      blocks.push(current.join('\n'))
      current = []
    } else if (fence || line.trim() !== '') current.push(line)
  }
  if (current.length) blocks.push(current.join('\n'))
  return blocks
}

/** An agent's text. It can grow: finished blocks stay as they are, only the last one changes. */
export const Markdown = memo(function Markdown({ text, small }: { text: string; small?: boolean }) {
  const blocks = useMemo(() => blocksOf(text), [text])
  return (
    <View style={styles.blocks}>
      {blocks.map((block, i) => (
        <MarkdownPart key={i} text={block} small={small} />
      ))}
    </View>
  )
})

const styles = StyleSheet.create({
  blocks: { gap: 11 },
  code: { borderRadius: 9, borderWidth: StyleSheet.hairlineWidth },
  codeInner: { paddingHorizontal: 14, paddingVertical: 12 },
  codeText: { fontFamily: monoFont, fontSize: 12.5, lineHeight: 20 },
  quote: { borderLeftWidth: 2, paddingLeft: 14 },
  list: { gap: 5 },
  item: { flexDirection: 'row', gap: 8 },
  itemBody: { flex: 1 },
  marker: { minWidth: 14, fontVariant: ['tabular-nums'] },
  box: { width: 15, height: 15, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  table: { borderRadius: 9, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  tableRow: { flexDirection: 'row' },
  cell: { paddingHorizontal: 12, paddingVertical: 7 },
  picture: { width: '100%', height: 200, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth },
  missing: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
})
