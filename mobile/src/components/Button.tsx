import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useColors } from '@/lib/theme'

type Props = {
  label: string
  onPress: () => void
  /** `soft`: a gray fill, for the other choices beside a primary one on a card. */
  variant?: 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
  /** 32px tall, for a card or a row; still 44px to touch. */
  small?: boolean
  loading?: boolean
  disabled?: boolean
  icon?: ReactNode
}

export default function Button({ label, onPress, variant = 'primary', small, loading, disabled, icon }: Props) {
  const c = useColors()
  const inactive = disabled || loading
  const fill =
    variant === 'primary'
      ? c.foreground
      : variant === 'secondary'
        ? c.surface
        : variant === 'soft'
          ? c.washStrong
          : variant === 'danger'
            ? c.dangerSoft
            : 'transparent'
  const text = variant === 'primary' ? c.background : variant === 'danger' ? c.danger : c.foreground
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      hitSlop={small ? 6 : undefined}
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        { backgroundColor: fill, opacity: inactive ? 0.55 : pressed ? 0.8 : 1 },
        variant === 'secondary' && { borderWidth: StyleSheet.hairlineWidth, borderColor: c.border },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={text} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text numberOfLines={1} style={[styles.label, small && styles.smallLabel, { color: text }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: { height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  small: { height: 34, borderRadius: 9, paddingHorizontal: 12 },
  smallLabel: { fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 15, fontWeight: '500' },
})
