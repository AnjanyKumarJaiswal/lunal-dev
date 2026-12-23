import { router } from 'expo-router'
import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react'
import {
  BackHandler,
  type FlatListProps,
  Keyboard,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  type ScrollViewProps,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { GestureDetector, type PanGesture, useNativeGesture, usePanGesture } from 'react-native-gesture-handler'
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import Animated, {
  Easing,
  scrollTo,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { useColors } from '@/lib/theme'

/*
 * Every sheet from the bottom of the screen: pickers, action lists, usage. It's
 * what a route draws, and that route is a `bottomSheet` in the root layout: a
 * see-through screen over the one that opened it.
 *
 * Drawn here and not by the system (`presentation: 'formSheet'`), which on iOS
 * sets the size of a list inside it itself: over the title, and edge to edge.
 *
 * It only ever moves (a transform, on the UI thread): it's always laid out as tall
 * as the room there is, and pushed down until what shows is as tall as its contents.
 */

/** For a route that draws a BottomSheet: the sheet does the moving. */
export const bottomSheet = {
  presentation: 'transparentModal',
  animation: 'none',
  gestureEnabled: false,
  headerShown: false,
  contentStyle: { backgroundColor: 'transparent' },
} as const

const CURVE = Easing.bezier(0.22, 1, 0.36, 1)
const IN = { duration: 280, easing: CURVE }
const RESIZE = { duration: 240, easing: CURVE }
const OUT = { duration: 200, easing: Easing.out(Easing.quad) }
/** The grabber and the title: a drag that starts here moves the sheet, however far its list is scrolled. */
const HEADER = 62
/** Between the rows of a sheet, so a pressed one doesn't touch the picked one. */
export const SHEET_GAP = 4

interface Sheet {
  /** Shuts it, then does `after`, once the way is clear for another screen, sheet or alert. */
  close: (after?: () => void) => void
  pan: PanGesture
  /** How far down it's pushed by a finger, or while it opens and shuts. */
  down: SharedValue<number>
  /** How far its list is scrolled. */
  scrolled: SharedValue<number>
}

const SheetContext = createContext<Sheet | null>(null)

/** From inside a sheet: `close`. */
export const useSheet = () => use(SheetContext)!

export default function BottomSheet({
  title,
  onBack,
  height,
  children,
}: {
  title?: string
  /** An arrow before the title, for a page behind another. */
  onBack?: () => void
  /** As tall as its contents without it. Up to 1: a share of the screen (0.6); more: points. Never past the top of the screen. */
  height?: number
  children: ReactNode
}) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const screen = useWindowDimensions()
  const [closing, setClosing] = useState(false)
  const closed = useRef(false)
  const after = useRef<(() => void) | undefined>(undefined)

  /** The most it can take. */
  const room = useSharedValue(0)
  /** What it takes. */
  const tall = useSharedValue(0)
  const down = useSharedValue(0)
  const scrolled = useSharedValue(0)
  const opened = useRef(false)

  const leave = () => {
    if (router.canGoBack()) router.back()
    else router.replace('/')
    // A beat for the system to take the screen away: iOS shows nothing new over one that's leaving.
    if (after.current) setTimeout(after.current, 100)
  }
  const close = (then?: () => void) => {
    if (closed.current) return
    closed.current = true
    after.current = then
    setClosing(true)
    Keyboard.dismiss()
    down.value = withTiming(tall.value, OUT, () => {
      'worklet'
      scheduleOnRN(leave)
    })
  }

  // The keyboard of the screen under it goes away. Until it has, it isn't ours to make room for.
  const { height: keyboard } = useReanimatedKeyboardAnimation()
  const ours = useSharedValue(false)
  useAnimatedReaction(
    () => keyboard.value === 0,
    (gone) => {
      if (gone) ours.value = true
    },
  )
  useEffect(() => Keyboard.dismiss(), [])

  const latestClose = useRef(close)
  useEffect(() => {
    latestClose.current = close
  })
  useEffect(() => {
    if (Platform.OS !== 'android') return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      latestClose.current()
      return true
    })
    return () => back.remove()
  }, [])

  const onContents = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height
    if (closed.current || !next) return
    if (opened.current) {
      tall.value = withTiming(next, RESIZE)
      return
    }
    opened.current = true
    tall.value = next
    down.value = next
    down.value = withTiming(0, IN)
  }

  /** Where it was when the finger took it, and the part of the finger's way that scrolled its list instead. */
  const from = useSharedValue(0)
  const spent = useSharedValue(0)
  const byHeader = useSharedValue(false)
  const pan = usePanGesture({
    enabled: !closing,
    // Down only: up is for the list.
    activeOffsetY: 8,
    failOffsetX: [-24, 24],
    onBegin: (event) => {
      'worklet'
      byHeader.value = event.y < HEADER
    },
    onActivate: (event) => {
      'worklet'
      from.value = down.value
      spent.value = event.translationY
    },
    onUpdate: (event) => {
      'worklet'
      if (!byHeader.value && scrolled.value > 0 && down.value === 0) {
        spent.value = event.translationY
        return
      }
      down.value = Math.max(0, from.value + event.translationY - spent.value)
    },
    onDeactivate: (event) => {
      'worklet'
      if (down.value === 0) return
      if (event.velocityY > 700 || (down.value > tall.value / 3 && event.velocityY > -200)) scheduleOnRN(close)
      else down.value = withTiming(0, RESIZE)
    },
  })

  const moved = useAnimatedStyle(() => ({
    // Off the screen until it's been measured.
    transform: [{ translateY: room.value && tall.value ? room.value - tall.value + down.value : 9999 }],
  }))
  const scrim = useAnimatedStyle(() => ({ opacity: tall.value ? Math.max(0, 1 - down.value / tall.value) : 0 }))
  const rest = insets.bottom + 10
  const bottom = useAnimatedStyle(() => ({ height: Math.max(rest, ours.value ? Math.abs(keyboard.value) : 0) }), [rest])
  const body =
    height === undefined
      ? undefined
      : { height: Math.max(0, (height <= 1 ? height * screen.height : height) - (title ? HEADER : 22) - rest) }

  return (
    <View
      accessibilityViewIsModal
      onAccessibilityEscape={() => close()}
      pointerEvents={closing ? 'none' : 'auto'}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => close()} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View
        pointerEvents="box-none"
        style={[styles.room, { top: insets.top + 10 }]}
        onLayout={(event) => {
          room.value = event.nativeEvent.layout.height
        }}
      >
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.sheet, { backgroundColor: c.surface }, moved]}>
            <View onLayout={onContents} style={styles.contents}>
              <View style={[styles.grabber, { backgroundColor: c.borderStrong }]} />
              {title ? (
                <View style={styles.titleRow}>
                  {onBack ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Back"
                      hitSlop={6}
                      onPress={onBack}
                      style={({ pressed }) => [styles.back, pressed && { backgroundColor: c.washStrong }]}
                    >
                      <Icon ios="chevron.left" md="chevron_left" size={18} color={c.foreground} />
                    </Pressable>
                  ) : null}
                  <Text accessibilityRole="header" numberOfLines={1} ellipsizeMode="middle" style={[styles.title, { color: c.foreground }]}>
                    {title}
                  </Text>
                </View>
              ) : null}
              <SheetContext value={{ close, pan, down, scrolled }}>
                <View style={[styles.body, body]}>{children}</View>
              </SheetContext>
              <Animated.View style={bottom} />
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  )
}

/** What a list in a sheet needs, so that a drag down from its top moves the sheet. */
const useSheetScroll = <T extends Animated.ScrollView | Animated.FlatList>() => {
  const { pan, down, scrolled } = useSheet()
  const ref = useAnimatedRef<T>()
  const gesture = useNativeGesture({ simultaneousWith: pan })
  const onScroll = useAnimatedScrollHandler((event) => {
    // The finger has the sheet: the list stays at its top.
    if (down.value > 0 && scrolled.value === 0) {
      if (event.contentOffset.y > 0) scrollTo(ref, 0, 0, false)
      return
    }
    scrolled.value = Math.max(0, event.contentOffset.y)
  })
  // The next page starts at its top.
  useEffect(
    () => () => {
      scrolled.value = 0
    },
    [scrolled],
  )
  return {
    gesture,
    props: {
      ref,
      onScroll,
      scrollEventThrottle: 16,
      bounces: false,
      overScrollMode: 'never',
      keyboardShouldPersistTaps: 'handled',
      keyboardDismissMode: 'on-drag',
    } as const,
  }
}

/** A long list in a sheet: as tall as its rows, scrolling once they don't fit. */
export function SheetList<Item>({ style, ...list }: Omit<FlatListProps<Item>, 'onScroll' | 'CellRendererComponent'>) {
  const { gesture, props } = useSheetScroll<Animated.FlatList<Item>>()
  return (
    <GestureDetector gesture={gesture}>
      <Animated.FlatList {...list} {...props} style={[styles.scroll, style]} />
    </GestureDetector>
  )
}

/** The same for anything else that may not fit. */
export function SheetScroll({ style, children, ...scroll }: Omit<ScrollViewProps, 'onScroll'>) {
  const { gesture, props } = useSheetScroll<Animated.ScrollView>()
  return (
    <GestureDetector gesture={gesture}>
      <Animated.ScrollView {...scroll} {...props} style={[styles.scroll, style]}>
        {children}
      </Animated.ScrollView>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  room: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' },
  // In the middle of anything much wider than a phone.
  sheet: { flex: 1, width: '100%', maxWidth: 640, borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden' },
  contents: { maxHeight: '100%' },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 999, marginTop: 7, marginBottom: 10 },
  titleRow: { height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 4 },
  title: { flexShrink: 1, fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: -10, marginRight: 4 },
  body: { flexShrink: 1, paddingHorizontal: 8 },
  scroll: { flexGrow: 0, flexShrink: 1 },
})
