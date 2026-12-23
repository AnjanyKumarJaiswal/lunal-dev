import { useEffect, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { WebView } from 'react-native-webview'
import { scheduleOnRN } from 'react-native-worklets'
import Button from '@/components/Button'
import { Text } from '@/components/Text'
import { apiUrl } from '@/lib/config'
import { DEVTOOLS_SETUP, type Devtools, devtoolsUrl, type Target, targetFor } from '@/lib/devtools'
import { getPref, setPref } from '@/lib/prefs'
import { useColors } from '@/lib/theme'

const SPLIT = 'lunal.devtools.split'
const LEAST = 0.2
const MOST = 0.85
/** With the keyboard up there's little room: most of it is for what's typed in. */
const TYPING = 0.7

/** DevTools under the Browser's page, sized by the grip at its top. */
export default function DevtoolsPanel({
  devtools,
  pageId,
  room,
  typing,
  onTyping,
  onReload,
  onClose,
}: {
  devtools: Devtools
  /** Which connected page it's for (see `targetFor`). */
  pageId: string | null | undefined
  /** How tall it and the page are together. */
  room: SharedValue<number>
  /** The keyboard is up for something in here. */
  typing: boolean
  onTyping: (typing: boolean) => void
  onReload: () => void
  onClose: () => void
}) {
  const c = useColors()
  const { token } = devtools
  const [targets, setTargets] = useState<Target[]>([])
  const [client] = useState(() => Math.random().toString(36).slice(2, 10))
  useEffect(() => {
    let stopped = false
    const look = async () => {
      try {
        const response = await fetch(`${apiUrl}/devtools/${token}/targets`, { cache: 'no-store' })
        const { data } = (await response.json()) as { data: Target[] }
        if (!stopped) setTargets(data)
      } catch {
        // Looked for again in a moment.
      }
    }
    void look()
    const timer = setInterval(() => void look(), 1500)
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [token])
  const target = targetFor(targets, pageId)

  const split = useSharedValue(Math.min(MOST, Math.max(LEAST, Number(getPref(SPLIT)) || 0.6)))
  const from = useSharedValue(0)
  const save = (value: number) => setPref(SPLIT, value.toFixed(3))
  const pan = usePanGesture({
    hitSlop: { top: 10, bottom: 6 },
    onActivate: () => {
      'worklet'
      from.value = split.value
    },
    onUpdate: (event) => {
      'worklet'
      if (room.value) split.value = Math.min(MOST, Math.max(LEAST, from.value - event.translationY / room.value))
    },
    onDeactivate: () => {
      'worklet'
      scheduleOnRN(save, split.value)
    },
  })
  const height = useAnimatedStyle(() => ({ height: room.value * (typing ? Math.max(TYPING, split.value) : split.value) }), [typing])

  return (
    <Animated.View style={height}>
      <GestureDetector gesture={pan}>
        <View accessible accessibilityLabel="Resize DevTools" style={[styles.grip, { backgroundColor: c.tray, borderColor: c.border }]}>
          <View style={[styles.handle, { backgroundColor: c.borderStrong }]} />
        </View>
      </GestureDetector>
      {target ? (
        <WebView
          // Reloaded, the page connects anew: DevTools starts over with it.
          key={`${target.id}:${target.connectedAt}`}
          source={{ uri: devtoolsUrl(apiUrl, devtools, target, client) }}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={({ url }) => url.startsWith(`${apiUrl}/devtools/`) || url.startsWith('about:')}
          setSupportMultipleWindows={false}
          injectedJavaScriptBeforeContentLoaded={DEVTOOLS_SETUP}
          // It looks for Safari by name, to load what WebKit lacks.
          applicationNameForUserAgent={Platform.OS === 'ios' ? 'Version/18.0 Safari/604.1' : undefined}
          onMessage={({ nativeEvent }) => (nativeEvent.data === 'close' ? onClose() : onTyping(nativeEvent.data === 'focus'))}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          hideKeyboardAccessoryView
          allowsLinkPreview={false}
          webviewDebuggingEnabled={__DEV__}
          style={[styles.fill, { backgroundColor: c.background }]}
        />
      ) : (
        <View style={[styles.waiting, { backgroundColor: c.background }]}>
          <Text style={[styles.note, { color: c.fgMuted }]}>Waiting for the page to connect…</Text>
          <Button small variant="secondary" label="Reload page" onPress={onReload} />
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grip: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  handle: { width: 36, height: 4, borderRadius: 2 },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 },
  note: { fontSize: 14, textAlign: 'center' },
})
