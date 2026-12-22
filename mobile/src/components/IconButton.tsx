import type { ComponentProps } from 'react'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'
import Icon from '@/components/Icon'
import { useColors } from '@/lib/theme'

/** A bare icon to press: 36px, 44 to touch. */
export default function IconButton({
  label,
  ios,
  md,
  size = 18,
  color,
  loading,
  disabled,
  onPress,
}: {
  label: string
  ios: ComponentProps<typeof Icon>['ios']
  md: ComponentProps<typeof Icon>['md']
  size?: number
  color?: string
  loading?: boolean
  disabled?: boolean
  onPress: () => void
}) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.button, disabled && { opacity: 0.4 }, pressed && { backgroundColor: c.washStrong }]}
    >
      {loading ? <ActivityIndicator size="small" color={c.fgSubtle} /> : <Icon ios={ios} md={md} size={size} color={color ?? c.fgMuted} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({ button: { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' } })
