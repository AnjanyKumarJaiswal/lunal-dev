import { memo, type ReactNode } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { monoFont, useColors } from '@/lib/theme'

type Props = {
  label: string
  /** For screen readers: what it picks ("Model"). */
  name: string
  icon?: ReactNode
  detail?: string
  mono?: boolean
  /** A size down, for inside the task box. */
  small?: boolean
  disabled?: boolean
  /** Shows what's picked, but it can't change now. */
  locked?: boolean
  onPress: () => void
}

/** A quiet button for a setting (environment, model, branch…): what's picked now. It opens a sheet. */
const Chip = memo(function Chip({ label, name, icon, detail, mono, small, disabled, locked, onPress }: Props) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${label}${detail ? `, ${detail}` : ''}`}
      accessibilityState={{ disabled: !!(disabled || locked) }}
      disabled={disabled || locked}
      onPress={onPress}
      hitSlop={small ? 8 : 6}
      style={({ pressed }) => [
        styles.chip,
        small && styles.small,
        disabled && { opacity: 0.55 },
        pressed && { backgroundColor: c.washStrong },
      ]}
    >
      {icon}
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={[styles.label, mono && styles.mono, small && styles.smallLabel, { color: c.fgMuted }]}
      >
        {label}
      </Text>
      {detail ? (
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.detail, { color: c.fgSubtle }]}>
          {detail}
        </Text>
      ) : null}
      {!locked && <Icon ios="chevron.down" md="expand_more" size={small ? 9 : 10} color={c.fgFaint} />}
    </Pressable>
  )
})
export default Chip

const styles = StyleSheet.create({
  chip: { height: 32, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 8, paddingHorizontal: 8 },
  small: { height: 28, gap: 5, borderRadius: 7, paddingHorizontal: 6 },
  smallLabel: { fontSize: 12.5 },
  label: { flexShrink: 1, fontSize: 13.5, fontWeight: '500' },
  mono: { fontFamily: monoFont, fontSize: 12.5, fontWeight: '400' },
  detail: { fontSize: 13.5 },
})
