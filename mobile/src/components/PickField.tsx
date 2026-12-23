import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { type Choice, type PickerPage, usePicker } from '@/components/Picker'
import { Text } from '@/components/Text'
import { monoFont, useColors } from '@/lib/theme'

interface Pick {
  /** What it picks: its label, and the sheet's title. */
  label: string
  value: string
  options: Choice[]
  onChange: (id: string) => void
  /** While nothing is picked, or its option isn't known yet. */
  placeholder?: string
  mono?: boolean
  disabled?: boolean
  actions?: PickerPage['actions']
}

const useChoice = ({ label, value, options, onChange, placeholder, mono, actions }: Pick) => {
  const picked = options.find((option) => option.id === value)
  const open = usePicker({
    title: label,
    pages: [{ key: 'pick', label, choices: options, selected: value, mono, actions, onPick: (id) => onChange(id) }],
  })
  return { open: () => open(), text: picked?.label ?? (value || placeholder || 'Choose'), empty: !picked && !value, icon: picked?.icon }
}

/** A field that opens a sheet of choices, beside text fields in a form. */
export default function PickField({ hint, hideLabel, icon, ...pick }: Pick & { hint?: string; hideLabel?: boolean; icon?: ReactNode }) {
  const c = useColors()
  const { open, text, empty, icon: own } = useChoice(pick)
  return (
    <View style={styles.field}>
      {!hideLabel && <Text style={[styles.label, { color: c.fgMuted }]}>{pick.label}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${pick.label}: ${text}`}
        disabled={pick.disabled}
        onPress={open}
        style={({ pressed }) => [
          styles.box,
          { backgroundColor: pressed ? c.washStrong : c.wash, borderColor: c.border },
          pick.disabled && { opacity: 0.55 },
        ]}
      >
        {own ?? icon}
        <Text numberOfLines={1} style={[styles.text, pick.mono && styles.mono, { color: empty ? c.fgFaint : c.foreground }]}>
          {text}
        </Text>
        <Icon ios="chevron.up.chevron.down" md="unfold_more" size={13} color={c.fgFaint} />
      </Pressable>
      {hint ? <Text style={[styles.hint, { color: c.fgSubtle }]}>{hint}</Text> : null}
    </View>
  )
}

/** A setting in a card: its name and what it does, what's picked at the right. Opens the same sheet. */
export function PickRow({ first, line, tile, ...pick }: Pick & { first?: boolean; line?: string; tile?: ReactNode }) {
  const c = useColors()
  const { open, text, icon } = useChoice(pick)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${pick.label}: ${text}`}
      disabled={pick.disabled}
      onPress={open}
      style={({ pressed }) => [
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
        tile ? styles.tiled : null,
        pressed && { backgroundColor: c.wash },
      ]}
    >
      <View style={[styles.rowTop, tile ? styles.tiledTop : null]}>
        {tile}
        <Text style={[styles.rowTitle, { color: c.foreground }]}>{pick.label}</Text>
        <View style={styles.rowValue}>
          {icon}
          <Text numberOfLines={1} style={[styles.value, pick.mono && styles.mono, { color: c.fgMuted }]}>
            {text}
          </Text>
        </View>
        <Icon ios="chevron.up.chevron.down" md="unfold_more" size={12} color={c.fgFaint} />
      </View>
      {line ? <Text style={[styles.hint, { color: c.fgSubtle }]}>{line}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500' },
  box: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  text: { flex: 1, fontSize: 16 },
  mono: { fontFamily: monoFont, fontSize: 14 },
  hint: { fontSize: 12.5, lineHeight: 17 },
  row: { gap: 4, paddingHorizontal: 16, paddingVertical: 13 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  // As tall as a Row with a tile.
  tiled: { paddingVertical: 12 },
  tiledTop: { gap: 12 },
  rowTitle: { fontSize: 15, fontWeight: '500' },
  rowValue: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 7 },
  value: { flexShrink: 1, fontSize: 14.5 },
})
