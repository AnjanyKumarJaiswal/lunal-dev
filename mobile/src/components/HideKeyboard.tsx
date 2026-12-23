import { Pressable, StyleSheet } from 'react-native'
import { KeyboardController, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import Icon from '@/components/Icon'
import { useColors } from '@/lib/theme'

/**
 * Puts the keyboard away. Fades in with it on the UI thread, and takes no room while it's down.
 * `floating`: over the end of what's behind it, at the right, on a round of its own.
 */
export default function HideKeyboard({ floating }: { floating?: boolean }) {
  const c = useColors()
  const keyboard = useReanimatedKeyboardAnimation()
  const shown = useAnimatedStyle(
    () => ({
      opacity: keyboard.progress.value,
      ...(floating ? {} : { width: 34 * keyboard.progress.value }),
      pointerEvents: keyboard.progress.value > 0.5 ? 'auto' : 'none',
    }),
    [floating],
  )
  return (
    <Animated.View style={[floating ? styles.floating : styles.hide, shown]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hide keyboard"
        hitSlop={6}
        onPress={() => void KeyboardController.dismiss()}
        style={({ pressed }) => [
          styles.button,
          floating
            ? [styles.round, { backgroundColor: c.surface, borderColor: c.border }, pressed && { opacity: 0.8 }]
            : pressed && { backgroundColor: c.washStrong },
        ]}
      >
        <Icon ios="keyboard.chevron.compact.down" md="keyboard_hide" size={18} color={c.fgMuted} />
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  hide: { overflow: 'hidden' },
  floating: { position: 'absolute', right: 10, bottom: 10 },
  // The same as the conversation's "scroll to the latest".
  round: { width: 38, height: 38, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, boxShadow: '0 4px 16px rgba(0,0,0,0.10)' },
  button: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
})
