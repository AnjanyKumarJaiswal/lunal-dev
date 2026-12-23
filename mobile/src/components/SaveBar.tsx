import { StyleSheet, View } from 'react-native'
import { KeyboardStickyView } from 'react-native-keyboard-controller'
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '@/components/Button'
import { Text } from '@/components/Text'
import { useColors } from '@/lib/theme'

/** How much room a page leaves for it (Page's `bottom`). */
export const SAVE_BAR = 64

/** Unsaved changes, at the bottom of the screen until they're saved or discarded; over the keyboard while typing. */
export default function SaveBar({
  open,
  saving,
  disabled,
  onSave,
  onDiscard,
}: {
  open: boolean
  saving: boolean
  disabled?: boolean
  onSave: () => void
  onDiscard?: () => void
}) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  if (!open) return null
  const bottom = Math.max(insets.bottom, 12)
  return (
    <KeyboardStickyView
      offset={{ closed: 0, opened: bottom - 8 }}
      style={[styles.place, { paddingBottom: bottom }]}
      pointerEvents="box-none"
    >
      <Animated.View
        entering={FadeInDown.duration(180)}
        exiting={FadeOutDown.duration(140)}
        style={[styles.bar, { backgroundColor: c.surface, borderColor: c.border }]}
      >
        <Text numberOfLines={1} style={[styles.text, { color: c.fgMuted }]}>
          Unsaved changes
        </Text>
        {onDiscard && <Button small label="Discard" variant="ghost" disabled={saving} onPress={onDiscard} />}
        <Button small label="Save" loading={saving} disabled={disabled} onPress={onSave} />
      </Animated.View>
    </KeyboardStickyView>
  )
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12 },
  bar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: 16,
    paddingRight: 9,
    boxShadow: '0 6px 24px rgba(0, 0, 0, 0.14)',
  },
  text: { flex: 1, fontSize: 14, fontWeight: '500' },
})
