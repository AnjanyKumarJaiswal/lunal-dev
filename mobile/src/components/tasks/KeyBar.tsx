import { type ReactNode, useEffect, useRef } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { haptics } from '@/lib/feedback'
import { monoFont, useColors } from '@/lib/theme'

/** A row of the keys a phone's keyboard lacks (Terminal, Desktop). They scroll; `pinned` stays at the right, behind a hairline. */
export default function KeyBar({
  children,
  pinned,
  bottom,
}: {
  children: ReactNode
  pinned: ReactNode
  /** The home indicator's room. */ bottom: number
}) {
  const c = useColors()
  return (
    <View style={[styles.bar, { backgroundColor: c.background, borderTopColor: c.border, paddingBottom: bottom }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        style={styles.fill}
        contentContainerStyle={styles.list}
      >
        {children}
      </ScrollView>
      <View style={[styles.pinned, { borderLeftColor: c.border }]}>{pinned}</View>
    </View>
  )
}

const HOLD_MS = 380
const REPEAT_MS = 65

export function Key({
  label,
  text,
  ios,
  md,
  on,
  repeats,
  onPress,
}: {
  label: string
  text?: string
  ios?: Parameters<typeof Icon>[0]['ios']
  md?: Parameters<typeof Icon>[0]['md']
  on?: boolean
  /** Held, it presses again and again. */
  repeats?: boolean
  onPress: () => void
}) {
  const c = useColors()
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const stop = () => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={on === undefined ? undefined : { selected: on }}
      delayLongPress={HOLD_MS}
      onPress={() => {
        haptics.press()
        onPress()
      }}
      onLongPress={
        repeats
          ? () => {
              stop()
              onPress()
              timer.current = setInterval(onPress, REPEAT_MS)
            }
          : undefined
      }
      onPressOut={stop}
      style={({ pressed }) => [styles.key, { backgroundColor: on ? c.foreground : pressed ? c.washStrong : c.wash }]}
    >
      {ios && md ? (
        <Icon ios={ios} md={md} size={16} color={on ? c.background : c.foreground} />
      ) : (
        <Text style={[styles.keyText, { color: on ? c.background : c.foreground }]}>{text}</Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'flex-start', borderTopWidth: StyleSheet.hairlineWidth },
  list: { gap: 6, paddingHorizontal: 8, paddingVertical: 6 },
  pinned: { paddingHorizontal: 8, paddingVertical: 6, borderLeftWidth: StyleSheet.hairlineWidth },
  key: { minWidth: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  keyText: { fontFamily: monoFont, fontSize: 13 },
})
