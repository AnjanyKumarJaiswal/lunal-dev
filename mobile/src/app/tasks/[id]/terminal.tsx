import * as Clipboard from 'expo-clipboard'
import { randomUUID } from 'expo-crypto'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { KeyboardController, useKeyboardState } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import AboveKeyboard from '@/components/AboveKeyboard'
import Button from '@/components/Button'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import { TERMINAL_HTML } from '@/components/tasks/terminal.generated'
import WithSandbox from '@/components/tasks/WithSandbox'
import { Text } from '@/components/Text'
import type { Task } from '@/hooks/useTasks'
import { api, getToken } from '@/lib/api'
import { apiUrl } from '@/lib/config'
import { confirmDestructive, haptics } from '@/lib/feedback'
import { isLocalUrl } from '@/lib/localAddress'
import { getPref, setPref } from '@/lib/prefs'
import { monoFont, useColors, useIsDark } from '@/lib/theme'

/** Most tabs in one task, as on web. */
const MAX_TABS = 5
/** Away longer than this, the link to the shell may be dead without knowing it: made anew. */
const STALE_MS = 15_000

interface Tab {
  /** The shell's name on the server: it keeps running when this screen is left. */
  sid: string
  number: number
  /** What the shell says it's doing. */
  title?: string
}
interface Saved {
  tabs: Tab[]
  active: string
}

const keyOf = (taskId: string) => `lunal.terminals.${taskId}`
const readSaved = (taskId: string): Saved | null => {
  try {
    const saved = JSON.parse(getPref(keyOf(taskId))) as Saved
    const tabs = saved.tabs.filter((tab) => typeof tab.sid === 'string' && typeof tab.number === 'number').slice(0, MAX_TABS)
    return tabs.length ? { tabs, active: tabs.some((tab) => tab.sid === saved.active) ? saved.active : tabs[0]!.sid } : null
  } catch {
    return null
  }
}
const freeNumber = (tabs: Tab[]) => {
  let number = 1
  while (tabs.some((tab) => tab.number === number)) number++
  return number
}

/** Shells in the task's sandbox. They keep running when this is left, and are the same ones web shows. */
export default function TerminalScreen() {
  // xterm runs in a web view, which the web build doesn't have.
  if (Platform.OS === 'web') return <EmptyState ios="terminal" md="terminal" title="Terminals are in the app" line="Open this task on your phone, or in Lunal on the web." />
  return <WithSandbox>{(task) => <Terminals key={task.id} task={task} />}</WithSandbox>
}

type Status = { state: 'connecting' | 'ready' | 'elsewhere'; message?: string }
type FromPage =
  | { type: 'loaded' | 'ctrl-used' }
  | { type: 'status'; sid: string; state: Status['state']; message?: string }
  | { type: 'title'; sid: string; title: string }
  | { type: 'token'; id: number }
  | { type: 'link'; url: string }
  | { type: 'copied'; text: string }

function Terminals({ task }: { task: Task }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const theme = useIsDark() ? 'dark' : 'light'
  const [{ tabs, active }, setTabs] = useState<Saved>(() => readSaved(task.id) ?? { tabs: [], active: '' })
  const [status, setStatus] = useState<Status>({ state: 'connecting' })
  const [ctrl, setCtrl] = useState(false)
  const [loaded, setLoaded] = useState(false)
  /** Bumped to load the page again, when the system closed it to free memory. */
  const [page, setPage] = useState(0)
  const view = useRef<WebView<object>>(null)
  // Its first colors only: later ones are sent, as a new source would load the page again.
  const [source] = useState(() => ({
    html: TERMINAL_HTML.replace('__THEME__', theme).replace('__BACKGROUND__', c.background).replace('__FOREGROUND__', c.foreground),
    // The page's origin is core's, which is what core lets in.
    baseUrl: new URL(apiUrl).origin,
  }))

  const tell = useCallback((message: object) => view.current?.injectJavaScript(`window.lunal && window.lunal(${JSON.stringify(message)}); true`), [])

  // The shells the sandbox has that aren't here (web's, a start script's): a tab each. None at all: a new one.
  useEffect(() => {
    let left = false
    void api
      .get<{ id: string; kind: string | null }[]>(`/tasks/${task.id}/terminals`)
      .catch(() => [])
      .then((running) => {
        if (left) return
        setTabs((current) => {
          const next = [...current.tabs]
          for (const shell of running) if (next.length < MAX_TABS && !next.some((tab) => tab.sid === shell.id)) next.push({ sid: shell.id, number: freeNumber(next) })
          if (!next.length) next.push({ sid: randomUUID(), number: 1 })
          return next.length === current.tabs.length ? current : { tabs: next, active: current.active || next[0]!.sid }
        })
      })
    return () => {
      left = true
    }
  }, [task.id])

  useEffect(() => {
    if (tabs.length) setPref(keyOf(task.id), JSON.stringify({ tabs: tabs.map(({ sid, number }) => ({ sid, number })), active }))
  }, [task.id, tabs, active])

  useEffect(() => {
    if (!loaded || !active) return
    setStatus({ state: 'connecting' })
    tell({ type: 'open', sid: active, url: `${apiUrl.replace(/^http/, 'ws')}/tasks/${task.id}/terminal` })
  }, [loaded, active, task.id, tell])

  useEffect(() => {
    if (loaded) tell({ type: 'theme', theme, background: c.background, foreground: c.foreground })
  }, [loaded, theme, c.background, c.foreground, tell])

  useEffect(() => {
    let leftAt = 0
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now()
      else if (state === 'active' && leftAt) {
        tell({ type: 'retry', force: Date.now() - leftAt > STALE_MS })
        leftAt = 0
      }
    })
    return () => watch.remove()
  }, [tell])

  const onMessage = (event: WebViewMessageEvent) => {
    const message = JSON.parse(event.nativeEvent.data) as FromPage
    switch (message.type) {
      case 'loaded':
        return setLoaded(true)
      case 'status':
        // A tab left meanwhile has nothing to say.
        if (message.sid === active) setStatus({ state: message.state, message: message.message })
        return
      case 'title':
        return setTabs((current) => ({ ...current, tabs: current.tabs.map((tab) => (tab.sid === message.sid ? { ...tab, title: message.title || undefined } : tab)) }))
      case 'token':
        return void getToken()
          .catch(() => null)
          .then((token) => tell({ type: 'token', id: message.id, token }))
      case 'ctrl-used':
        return setCtrl(false)
      case 'link':
        if (isLocalUrl(message.url)) router.push({ pathname: '/tasks/[id]/browser', params: { id: task.id, address: message.url } })
        else if (/^https?:/i.test(message.url)) void WebBrowser.openBrowserAsync(message.url)
        return
      case 'copied':
        if (!message.text) return
        void Clipboard.setStringAsync(message.text)
        haptics.success()
    }
  }

  const reload = () => {
    setLoaded(false)
    setPage((count) => count + 1)
  }
  const add = () => {
    const sid = randomUUID()
    setTabs((current) => ({ tabs: [...current.tabs, { sid, number: freeNumber(current.tabs) }], active: sid }))
  }
  const close = async (tab: Tab) => {
    if (!(await confirmDestructive('Close this terminal?', 'Anything still running in it stops.', 'Close'))) return
    tell({ type: 'kill' })
    const at = tabs.findIndex((other) => other.sid === tab.sid)
    const rest = tabs.filter((other) => other.sid !== tab.sid)
    if (rest.length) return setTabs({ tabs: rest, active: rest[Math.min(at, rest.length - 1)]!.sid })
    setPref(keyOf(task.id), '')
    router.back()
  }

  return (
    <AboveKeyboard rest={insets.bottom} style={{ backgroundColor: c.background }}>
      <View style={[styles.tabs, { borderBottomColor: c.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.tabList}>
          {tabs.map((tab) => {
            const on = tab.sid === active
            return (
              <View key={tab.sid} style={[styles.tab, on && { backgroundColor: c.washStrong }]}>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  hitSlop={{ top: 6, bottom: 6 }}
                  onPress={() => {
                    if (on) return
                    haptics.select()
                    setTabs((current) => ({ ...current, active: tab.sid }))
                  }}
                  style={[styles.tabName, !on && styles.tabAlone]}
                >
                  <Text numberOfLines={1} style={[styles.tabText, { color: on ? c.foreground : c.fgMuted }]}>
                    {tab.title || `Terminal ${tab.number}`}
                  </Text>
                </Pressable>
                {on && (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Close terminal ${tab.number}`} hitSlop={8} onPress={() => void close(tab)} style={styles.tabClose}>
                    <Icon ios="xmark" md="close" size={11} color={c.fgSubtle} />
                  </Pressable>
                )}
              </View>
            )
          })}
          {tabs.length > 0 && tabs.length < MAX_TABS && (
            <Pressable accessibilityRole="button" accessibilityLabel="New terminal" hitSlop={6} onPress={add} style={({ pressed }) => [styles.add, pressed && { backgroundColor: c.wash }]}>
              <Icon ios="plus" md="add" size={16} color={c.fgMuted} />
            </Pressable>
          )}
        </ScrollView>
      </View>

      <View style={styles.fill}>
        <WebView
          key={page}
          ref={view}
          source={source}
          originWhitelist={['*']}
          // Only the page itself: a link is handed over instead (onMessage).
          onShouldStartLoadWithRequest={({ url }) => url === 'about:blank' || url.replace(/\/$/, '') === source.baseUrl}
          setSupportMultipleWindows={false}
          onMessage={onMessage}
          onContentProcessDidTerminate={reload}
          onRenderProcessGone={reload}
          keyboardDisplayRequiresUserAction={false}
          hideKeyboardAccessoryView
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          allowsLinkPreview={false}
          textZoom={100}
          webviewDebuggingEnabled={__DEV__}
          style={{ backgroundColor: 'transparent' }}
          containerStyle={{ backgroundColor: c.background }}
        />
        {status.state !== 'ready' && (
          <View style={styles.over} pointerEvents="box-none">
            {status.state === 'connecting' && !status.message ? (
              <ActivityIndicator accessibilityLabel="Connecting to the sandbox" color={c.fgSubtle} />
            ) : (
              <View style={[styles.note, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Text style={[styles.noteText, { color: c.fgMuted }]}>{status.state === 'elsewhere' ? 'This terminal is open in another window.' : status.message}</Text>
                <Button small variant="secondary" label={status.state === 'elsewhere' ? 'Use it here' : 'Try again'} onPress={() => tell({ type: 'retry', force: true })} />
              </View>
            )}
          </View>
        )}
      </View>
      <Keys
        ctrl={ctrl}
        onCtrl={(on) => {
          setCtrl(on)
          tell({ type: 'ctrl', on })
        }}
        tell={tell}
      />
    </AboveKeyboard>
  )
}

/** What a phone's keyboard doesn't have, over it: Esc, Tab, Ctrl (for the next letter), the arrows and a few signs. */
function Keys({ ctrl, onCtrl, tell }: { ctrl: boolean; onCtrl: (on: boolean) => void; tell: (message: object) => void }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const typing = useKeyboardState((state) => state.isVisible)
  const key = (value: string) => () => tell({ type: 'key', key: value })
  const paste = async () => {
    const text = await Clipboard.getStringAsync()
    if (text) tell({ type: 'paste', text })
  }
  return (
    <View style={[styles.keys, { backgroundColor: c.background, borderTopColor: c.border, paddingBottom: insets.bottom }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" style={styles.fill} contentContainerStyle={styles.keyList}>
        <Key label="Escape" text="esc" onPress={key('\x1b')} />
        <Key label="Tab" text="tab" onPress={key('\t')} />
        <Key label="Control, for the next key" text="ctrl" on={ctrl} onPress={() => onCtrl(!ctrl)} />
        <Key label="Left" ios="arrow.left" md="arrow_back" repeats onPress={key('left')} />
        <Key label="Up" ios="arrow.up" md="arrow_upward" repeats onPress={key('up')} />
        <Key label="Down" ios="arrow.down" md="arrow_downward" repeats onPress={key('down')} />
        <Key label="Right" ios="arrow.right" md="arrow_forward" repeats onPress={key('right')} />
        <Key label="Stop what's running" text="^C" onPress={key('\x03')} />
        {['|', '/', '-', '~'].map((sign) => (
          <Key key={sign} label={sign} text={sign} onPress={key(sign)} />
        ))}
        <Key label="Paste" ios="doc.on.clipboard" md="content_paste" onPress={() => void paste()} />
        <Key label="Copy what's on screen" ios="doc.on.doc" md="content_copy" onPress={() => tell({ type: 'copy' })} />
      </ScrollView>
      {/* Stays put while the others scroll under its edge. */}
      <View style={[styles.pinned, { borderLeftColor: c.border }]}>
        <Key
          label={typing ? 'Hide keyboard' : 'Show keyboard'}
          ios={typing ? 'keyboard.chevron.compact.down' : 'keyboard'}
          md={typing ? 'keyboard_hide' : 'keyboard'}
          onPress={() => {
            tell({ type: 'keyboard', open: !typing })
            if (typing) void KeyboardController.dismiss()
          }}
        />
      </View>
    </View>
  )
}

const HOLD_MS = 380
const REPEAT_MS = 65

function Key({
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
      {ios && md ? <Icon ios={ios} md={md} size={16} color={c.foreground} /> : <Text style={[styles.keyText, { color: on ? c.background : c.foreground }]}>{text}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabs: { height: 42, borderBottomWidth: StyleSheet.hairlineWidth },
  tabList: { alignItems: 'center', gap: 4, paddingHorizontal: 10 },
  tab: { height: 32, flexDirection: 'row', alignItems: 'center', borderRadius: 9 },
  tabName: { height: '100%', justifyContent: 'center', paddingLeft: 12, paddingRight: 4 },
  tabAlone: { paddingRight: 12 },
  tabText: { maxWidth: 170, fontSize: 13.5, fontWeight: '500' },
  tabClose: { width: 28, height: 32, alignItems: 'center', justifyContent: 'center' },
  add: { width: 34, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  over: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 24 },
  note: { alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 16, maxWidth: 320 },
  noteText: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  keys: { flexDirection: 'row', alignItems: 'flex-start', borderTopWidth: StyleSheet.hairlineWidth },
  keyList: { gap: 6, paddingHorizontal: 8, paddingVertical: 6 },
  pinned: { paddingHorizontal: 8, paddingVertical: 6, borderLeftWidth: StyleSheet.hairlineWidth },
  key: { minWidth: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  keyText: { fontFamily: monoFont, fontSize: 13 },
})
