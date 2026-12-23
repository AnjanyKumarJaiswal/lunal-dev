import { type ReactNode, useEffect } from 'react'
import { StyleSheet, type TextStyle, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { Text } from '@/components/Text'
import { useColors } from '@/lib/theme'

/*
 * The app's small moving parts. Each runs on the UI thread, so it stays smooth
 * while JavaScript is busy with a reply, and rests with Reduce Motion.
 */

/** Three bouncing dots: the agent is at work. */
export function BouncingDots() {
  return (
    <View style={styles.dots} accessibilityLabel="Working">
      {[0, 1, 2].map((i) => (
        <Dot key={i} delay={i * 140} />
      ))}
    </View>
  )
}

function Dot({ delay }: { delay: number }) {
  const c = useColors()
  const still = useReducedMotion()
  const y = useSharedValue(0)
  useEffect(() => {
    if (still) return
    const ease = { duration: 300, easing: Easing.inOut(Easing.quad) }
    y.value = withDelay(delay, withRepeat(withSequence(withTiming(-5, ease), withTiming(0, ease), withTiming(0, { duration: 420 })), -1))
    return () => cancelAnimation(y)
  }, [delay, still, y])
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  return <Animated.View style={[styles.dot, { backgroundColor: c.fgSubtle }, style]} />
}

/** Something waiting, breathing softly: skeletons, a step that's running. */
export function Pulse({ children, on = true, style }: { children?: ReactNode; on?: boolean; style?: object }) {
  const still = useReducedMotion()
  const opacity = useSharedValue(1)
  useEffect(() => {
    if (!on || still) {
      cancelAnimation(opacity)
      opacity.value = 1
      return
    }
    opacity.value = withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true)
    return () => cancelAnimation(opacity)
  }, [on, still, opacity])
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }))
  return <Animated.View style={[style, animated]}>{children}</Animated.View>
}

/** A word that breathes while what it names goes on ("Thinking"). */
export function LiveText({ children, on, style }: { children: string; on: boolean; style?: TextStyle | (TextStyle | undefined)[] }) {
  if (!on) return <Text style={style}>{children}</Text>
  return (
    <Pulse>
      <Text style={style}>{children}</Text>
    </Pulse>
  )
}

/** Lines standing in for text that's on its way, as wide as `widths` (percent). */
export function SkeletonLines({ widths = [75, 50] }: { widths?: number[] }) {
  const c = useColors()
  return (
    <Pulse style={styles.lines}>
      {widths.map((width, i) => (
        <View key={i} style={{ width: `${width}%`, height: 11, borderRadius: 999, backgroundColor: c.washStrong }} />
      ))}
    </Pulse>
  )
}

/** Rows standing in for a list that's loading. */
export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  const c = useColors()
  return (
    <Pulse style={[styles.card, { borderColor: c.border, backgroundColor: c.surface }]}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
          <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: c.wash }} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ width: `${[52, 38, 60, 45, 34][i % 5]}%`, height: 11, borderRadius: 999, backgroundColor: c.washStrong }} />
            <View style={{ width: `${[34, 50, 28, 40, 46][i % 5]}%`, height: 9, borderRadius: 999, backgroundColor: c.wash }} />
          </View>
        </View>
      ))}
    </Pulse>
  )
}

const styles = StyleSheet.create({
  dots: { height: 24, flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  lines: { gap: 12, paddingTop: 6 },
  card: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
})
