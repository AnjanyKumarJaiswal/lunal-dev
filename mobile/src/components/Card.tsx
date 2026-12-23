import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { monoFont, useColors } from '@/lib/theme'

/** A settings group: its title above, then one card of rows divided by hairlines (design.md 5.1). `action` sits at the title's right, `footer` under the card. */
export function Section({
  title,
  note,
  footer,
  action,
  children,
}: {
  title?: string
  note?: string
  footer?: string
  action?: ReactNode
  children: ReactNode
}) {
  const c = useColors()
  return (
    <View style={styles.section}>
      {title ? (
        <View style={styles.sectionHead}>
          <View style={styles.sectionText}>
            <Text style={[styles.sectionTitle, { color: c.fgMuted }]}>{title}</Text>
            {note ? <Text style={[styles.sectionNote, { color: c.fgSubtle }]}>{note}</Text> : null}
          </View>
          {action}
        </View>
      ) : null}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>{children}</View>
      {footer ? <Text style={[styles.footer, { color: c.fgSubtle }]}>{footer}</Text> : null}
    </View>
  )
}

/** A row in a card: an optional tile, a title and a line, then a value or a chevron. */
export function Row({
  title,
  line,
  lines = 2,
  lineColor,
  value,
  valueColor,
  tile,
  first,
  danger,
  mono,
  right,
  action,
  onPress,
  onLongPress,
  chevron = !!onPress,
}: {
  title: string
  line?: string | null
  /** The most lines `line` takes. */
  lines?: number
  lineColor?: string
  value?: string
  valueColor?: string
  tile?: ReactNode
  first?: boolean
  danger?: boolean
  /** The title is a path, a branch or a variable. */
  mono?: boolean
  /** In place of a value: a spinner, a badge; a button, in a row that opens nothing itself. */
  right?: ReactNode
  /** A button of its own, beside what the row opens. */
  action?: ReactNode
  onPress?: () => void
  onLongPress?: () => void
  chevron?: boolean
}) {
  const c = useColors()
  const body = (
    <>
      {tile}
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={[styles.rowTitle, mono && styles.mono, { color: danger ? c.danger : c.foreground }]}>
          {title}
        </Text>
        {line ? (
          <Text numberOfLines={lines} style={[styles.rowLine, { color: lineColor ?? c.fgSubtle }]}>
            {line}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text numberOfLines={1} style={[styles.value, { color: valueColor ?? c.fgMuted }]}>
          {value}
        </Text>
      ) : null}
      {right}
      {chevron && <Icon ios="chevron.right" md="chevron_right" size={14} color={c.fgFaint} />}
    </>
  )
  const edge = !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }
  if (!onPress) return <View style={[styles.row, edge]}>{body}</View>
  const open = (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, action ? styles.beside : edge, pressed && { backgroundColor: c.wash }]}
    >
      {body}
    </Pressable>
  )
  if (!action) return open
  return (
    <View style={[styles.split, edge]}>
      {open}
      {action}
    </View>
  )
}

/** A 32px icon tile on a wash, before a row's title. */
export function Tile({ children }: { children: ReactNode }) {
  const c = useColors()
  return <View style={[styles.tile, { backgroundColor: c.wash }]}>{children}</View>
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 4 },
  sectionText: { flex: 1, gap: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '500' },
  sectionNote: { fontSize: 13, lineHeight: 18 },
  footer: { fontSize: 12.5, lineHeight: 17, paddingHorizontal: 4 },
  card: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  split: { flexDirection: 'row', alignItems: 'center', paddingRight: 16 },
  beside: { flex: 1, paddingRight: 12 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '500' },
  rowLine: { fontSize: 13, lineHeight: 18 },
  mono: { fontFamily: monoFont, fontSize: 13.5, fontWeight: '400' },
  value: { fontSize: 14.5, maxWidth: 190 },
  tile: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
})
