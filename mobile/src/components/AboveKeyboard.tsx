import { type ReactNode, useLayoutEffect } from 'react'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { useKeyboardHandler, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'

/**
 * A screen that ends above the keyboard, moving with it frame by frame on the UI
 * thread. It has to reach the bottom of the window: then the keyboard's height is
 * all there is to know. (The library's KeyboardAvoidingView measures where it is
 * on the screen instead, and got it wrong under our headers.)
 */
export default function AboveKeyboard({
  rest = 0,
  gap = 0,
  slide = false,
  style,
  children,
}: {
  /** The room its content already leaves at the bottom, for the home indicator. */
  rest?: number
  /** Left between its content and the keyboard. */
  gap?: number
  /** Moves up as one piece and is laid out again once it's there: for long lists, too heavy to lay out on every frame. */
  slide?: boolean
  style?: StyleProp<ViewStyle>
  children: ReactNode
}) {
  // Negative while the keyboard is up.
  const { height } = useReanimatedKeyboardAnimation()
  /** With `slide`: what pushes its top back down on screen, once it has moved. */
  const top = useSharedValue(0)

  useLayoutEffect(() => {
    // Opened with the keyboard already up.
    top.value = Math.max(0, Math.abs(height.value) + gap - rest)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [])
  useKeyboardHandler(
    {
      onStart: (event) => {
        'worklet'
        if (event.height === 0) top.value = 0
      },
      onInteractive: () => {
        'worklet'
        top.value = 0
      },
      onEnd: (event) => {
        'worklet'
        top.value = event.height > 0 ? Math.max(0, event.height + gap - rest) : 0
      },
    },
    [gap, rest],
  )
  const moved = useAnimatedStyle(() => {
    const lift = Math.max(0, Math.abs(height.value) + gap - rest)
    return slide ? { paddingTop: top.value, transform: [{ translateY: -lift }] } : { paddingBottom: lift }
  }, [gap, rest, slide])

  return <Animated.View style={[styles.fill, style, moved]}>{children}</Animated.View>
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
