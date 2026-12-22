import { Pressable, StyleSheet } from 'react-native'
import { KeyboardController, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import Icon from '@/components/Icon'
import { useColors } from '@/lib/theme'

/** Puts the keyboard away. Fades in with it on the UI thread, and takes no room while it's down. */
export default function HideKeyboard() {
  const c = useColors()
  const keyboard = useReanimatedKeyboardAnimation()
  const shown = useAnimatedStyle(() => ({
    opacity: keyboard.progress.value,
    width: 34 * keyboard.progress.value,
    pointerEvents: keyboard.progress.value > 0.5 ? 'auto' : 'none',
  }))
  return (
    <Animated.View style={[styles.hide, shown]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hide keyboard"
        hitSlop={6}
        onPress={() => void KeyboardController.dismiss()}
        style={({ pressed }) => [styles.button, pressed && { backgroundColor: c.washStrong }]}
      >
        <Icon ios="keyboard.chevron.compact.down" md="keyboard_hide" size={18} color={c.fgMuted} />
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  hide: { overflow: 'hidden' },
  button: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
})
