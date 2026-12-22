import { Stack } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import Button from '@/components/Button'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import WithSandbox from '@/components/tasks/WithSandbox'
import { Text } from '@/components/Text'
import type { Task } from '@/hooks/useTasks'
import { api, apiErrorMessage } from '@/lib/api'
import { confirmDestructive, haptics, notify } from '@/lib/feedback'
import { getPref, setPref } from '@/lib/prefs'
import { openText } from '@/lib/textScreen'
import { monoFont, useColors } from '@/lib/theme'

/** The sandbox's Linux desktop, streamed to the phone. */
export default function DesktopScreen() {
  if (Platform.OS === 'web') return <EmptyState ios="display" md="desktop_windows" title="The desktop is in the app" line="Open this task on your phone, or in Lunal on the web." />
  return <WithSandbox>{(task) => <Desktop key={task.id} task={task} />}</WithSandbox>
}

type Status = { state: 'off' | 'starting' } | { state: 'connecting' | 'on'; url: string } | { state: 'closed'; message: string }

/**
 * The viewer in a frame, as web has it: that's when it reports its connection.
 * The frame can run its own scripts and nothing more: it can't take the page
 * over. `turn` lays the desktop along the phone, to be held sideways.
 */
const pageOf = (url: string) => {
  const { origin } = new URL(url)
  const quoted = (text: string) => JSON.stringify(text).replaceAll('<', '\\u003c')
  return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}
.turned iframe{width:100vh;height:100vw;transform-origin:0 0;transform:translateX(100vw) rotate(90deg)}</style>
<body><script>
const frame = document.createElement('iframe')
frame.sandbox = 'allow-scripts allow-same-origin allow-forms'
frame.allow = 'clipboard-read; clipboard-write'
frame.src = ${quoted(url)}
document.body.append(frame)
window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow || event.origin !== ${quoted(origin)}) return
  const { action, value } = event.data || {}
  if (action === 'connection_state' || action === 'disconnectrx') window.ReactNativeWebView.postMessage(JSON.stringify({ action, value }))
})
window.turn = (on) => document.body.classList.toggle('turned', on)
</script>`
}

function Desktop({ task }: { task: Task }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const key = `lunal.desktop.${task.id}`
  const view = useRef<WebView<object>>(null)
  const [status, setStatus] = useState<Status>({ state: 'off' })
  const [stopping, setStopping] = useState(false)
  const [turned, setTurned] = useState(false)
  const on = status.state === 'on'
  const url = status.state === 'connecting' || status.state === 'on' ? status.url : null

  const start = async () => {
    setStatus({ state: 'starting' })
    setTurned(false)
    try {
      // The first time it may have to be installed: up to a few minutes. After that, seconds.
      const session = await api.post<{ url: string }>(`/tasks/${task.id}/desktop`, undefined, { timeout: 330_000 })
      const link = new URL(session.url)
      // Shrunk to the phone, rather than the desktop taking the phone's size: the agent and web keep theirs.
      link.searchParams.set('resize', 'scale')
      setStatus({ state: 'connecting', url: link.toString() })
      setPref(key, '1')
    } catch (error) {
      setStatus({ state: 'closed', message: apiErrorMessage(error) })
    }
  }

  // It was on when this was last left: back to it.
  const asked = useRef(false)
  useEffect(() => {
    if (asked.current) return
    asked.current = true
    if (getPref(key) && task.sandbox?.status === 'RUNNING') void start()
  })

  const stop = async () => {
    if (!(await confirmDestructive('Stop the desktop?', 'Everything open on it closes. The sandbox and your work stay.', 'Stop'))) return
    setStopping(true)
    try {
      await api.delete(`/tasks/${task.id}/desktop`, { timeout: 60_000 })
      setStatus({ state: 'off' })
      setTurned(false)
      setPref(key, '')
    } catch (error) {
      notify("Couldn't stop the desktop", apiErrorMessage(error))
    } finally {
      setStopping(false)
    }
  }

  const onMessage = (event: WebViewMessageEvent) => {
    let message: { action?: string; value?: unknown }
    try {
      message = JSON.parse(event.nativeEvent.data) as typeof message
    } catch {
      return
    }
    if (message.action === 'disconnectrx') setStatus({ state: 'closed', message: 'Lost the connection to the desktop.' })
    else if (message.value === 'connected') setStatus((now) => (now.state === 'connecting' ? { state: 'on', url: now.url } : now))
    // It tries again by itself after a drop.
    else if (message.value === 'connecting') setStatus((now) => (now.state === 'on' ? { state: 'connecting', url: now.url } : now))
  }

  /** One after another, in the order they were pressed. */
  const line = useRef<Promise<unknown>>(Promise.resolve())
  const act = (action: { type: 'type'; text: string } | { type: 'key'; keys: string }) => {
    line.current = line.current
      .then(() => api.post(`/tasks/${task.id}/desktop/actions`, action, { timeout: 40_000 }))
      .catch((error: unknown) => {
        haptics.error()
        notify("That didn't reach the desktop", apiErrorMessage(error))
      })
  }
  const type = () =>
    openText({
      title: 'Type on the desktop',
      line: 'It goes where the cursor is: tap a field on the desktop first.',
      value: '',
      placeholder: 'Text',
      action: 'Type it',
      onDone: (text) => {
        // Core takes 5,000 characters at a time.
        const letters = [...text]
        for (let at = 0; at < letters.length; at += 2000) act({ type: 'type', text: letters.slice(at, at + 2000).join('') })
      },
    })

  return (
    <View style={[styles.fill, { backgroundColor: on ? '#000000' : c.background }]}>
      <Stack.Screen
        options={{
          headerRight:
            status.state === 'off' || status.state === 'starting'
              ? undefined
              : () => (
                  <View style={styles.right}>
                    <IconButton label="Reconnect" ios="arrow.clockwise" md="refresh" color={c.foreground} disabled={stopping} onPress={() => void start()} />
                    <IconButton label="Stop desktop" ios="power" md="power_settings_new" color={c.danger} loading={stopping} onPress={() => void stop()} />
                  </View>
                ),
        }}
      />
      <View style={styles.fill}>
        {url && (
          <WebView
            key={url}
            ref={view}
            // The viewer's own scheme: a secure page can't frame one that isn't.
            source={{ html: pageOf(url), baseUrl: `${new URL(url).protocol}//desktop.lunal.invalid` }}
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={(request) => !request.isTopFrame || /^(about:blank$|https?:\/\/desktop\.lunal\.invalid\/?$)/.test(request.url)}
            setSupportMultipleWindows={false}
            onMessage={onMessage}
            onContentProcessDidTerminate={() => setStatus({ state: 'closed', message: 'The phone closed it to free memory.' })}
            onRenderProcessGone={() => setStatus({ state: 'closed', message: 'The phone closed it to free memory.' })}
            onError={({ nativeEvent }) => setStatus({ state: 'closed', message: nativeEvent.description })}
            mixedContentMode="always"
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            contentInsetAdjustmentBehavior="never"
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            hideKeyboardAccessoryView
            allowsLinkPreview={false}
            webviewDebuggingEnabled={__DEV__}
            style={{ backgroundColor: '#000000', opacity: on ? 1 : 0 }}
          />
        )}
        {!on && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}>
            {status.state === 'starting' || status.state === 'connecting' ? (
              <View style={styles.center}>
                <ActivityIndicator color={c.fgSubtle} />
                <Text style={[styles.note, { color: c.fgMuted }]}>{status.state === 'starting' ? 'Starting the desktop…' : 'Connecting…'}</Text>
                {status.state === 'starting' && <Text style={[styles.small, { color: c.fgSubtle }]}>The first time can take a few minutes.</Text>}
              </View>
            ) : (
              <EmptyState
                ios="display"
                md="desktop_windows"
                title={status.state === 'closed' ? 'Desktop disconnected' : 'Desktop is off'}
                line={status.state === 'closed' ? status.message : 'A Linux desktop in the sandbox, with a browser and the apps the agent opens.'}
              >
                <View style={styles.start}>
                  <Button label={status.state === 'closed' ? 'Reconnect' : 'Start desktop'} onPress={() => void start()} />
                </View>
              </EmptyState>
            )}
          </View>
        )}
      </View>
      {on && (
        <View style={[styles.keys, { backgroundColor: c.background, borderTopColor: c.border, paddingBottom: insets.bottom }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.fill} contentContainerStyle={styles.keyList}>
            <Pressable accessibilityRole="button" accessibilityLabel="Type text" onPress={type} style={({ pressed }) => [styles.key, styles.typeKey, { backgroundColor: pressed ? c.washStrong : c.wash }]}>
              <Icon ios="keyboard" md="keyboard" size={17} color={c.foreground} />
              <Text style={[styles.typeText, { color: c.foreground }]}>Type</Text>
            </Pressable>
            {KEYS.map(({ label, text, keys }) => (
              <Pressable
                key={keys}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => {
                  haptics.press()
                  act({ type: 'key', keys })
                }}
                style={({ pressed }) => [styles.key, { backgroundColor: pressed ? c.washStrong : c.wash }]}
              >
                <Text style={[styles.keyText, { color: c.foreground }]}>{text}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <IconButton
            label={turned ? 'Turn upright' : 'Turn sideways'}
            ios="rotate.right"
            md="screen_rotation"
            color={turned ? c.accent : c.foreground}
            onPress={() => {
              setTurned(!turned)
              view.current?.injectJavaScript(`window.turn(${!turned}); true`)
            }}
          />
        </View>
      )}
    </View>
  )
}

const KEYS = [
  { label: 'Enter', text: '⏎', keys: 'Return' },
  { label: 'Backspace', text: '⌫', keys: 'BackSpace' },
  { label: 'Tab', text: 'tab', keys: 'Tab' },
  { label: 'Escape', text: 'esc', keys: 'Escape' },
  { label: 'Copy', text: '^C', keys: 'ctrl+c' },
  { label: 'Paste', text: '^V', keys: 'ctrl+v' },
  { label: 'Select all', text: '^A', keys: 'ctrl+a' },
  { label: 'Undo', text: '^Z', keys: 'ctrl+z' },
  { label: 'Address bar', text: '^L', keys: 'ctrl+l' },
  { label: 'Page up', text: 'pgup', keys: 'Prior' },
  { label: 'Page down', text: 'pgdn', keys: 'Next' },
]

const styles = StyleSheet.create({
  fill: { flex: 1 },
  right: { flexDirection: 'row', gap: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  note: { fontSize: 14 },
  small: { fontSize: 13 },
  start: { marginTop: 14, minWidth: 160 },
  keys: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, paddingRight: 10 },
  keyList: { gap: 6, paddingHorizontal: 10, paddingVertical: 7 },
  key: { minWidth: 42, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  typeKey: { flexDirection: 'row', gap: 7, paddingHorizontal: 12 },
  typeText: { fontSize: 14, fontWeight: '500' },
  keyText: { fontFamily: monoFont, fontSize: 13 },
})
