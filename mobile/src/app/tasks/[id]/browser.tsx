import { router, Stack, useLocalSearchParams } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useRef, useState } from 'react'
import { BackHandler, Platform, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { WebView, type WebViewNavigation } from 'react-native-webview'
import Button from '@/components/Button'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import WithSandbox from '@/components/tasks/WithSandbox'
import { Text, TextInput } from '@/components/Text'
import type { Task } from '@/hooks/useTasks'
import { api, apiErrorMessage } from '@/lib/api'
import { haptics } from '@/lib/feedback'
import { parseAddress } from '@/lib/localAddress'
import { getPref, setPref } from '@/lib/prefs'
import { noFocusRing, useColors } from '@/lib/theme'

/** The sandbox's own servers, seen from the phone: web's Browser, its toolbar over the page. */
export default function BrowserScreen() {
  return <WithSandbox>{(task) => <Browser key={task.id} task={task} />}</WithSandbox>
}

interface Page {
  port: number
  /** The preview's address, without a slash at its end: a path goes after it. */
  base: string
  /** Where its pages are, once open. */
  origin: string
  /** Where it was opened: what's gone to from there is the web view's own. */
  url: string
}

const hostOf = (address: string) => address.match(/^[^/?#]*/)?.[0] ?? address
/** The gateway's page while nothing answers. It tries again by itself every few seconds. */
const NOTHING = /^Nothing is running on port \d+$/

function Browser({ task }: { task: Task }) {
  const { address: asked } = useLocalSearchParams<{ address?: string }>()
  const c = useColors()
  const view = useRef<WebView<object>>(null)
  const key = `lunal.address.${task.id}`
  const [address, setAddress] = useState(() => asked || getPref(key) || 'localhost:3000')
  const [page, setPage] = useState<Page | null>(null)
  /** Bumped to open the page anew. */
  const [opens, setOpens] = useState(0)
  const [nav, setNav] = useState<Pick<WebViewNavigation, 'canGoBack' | 'canGoForward' | 'url' | 'title'> | null>(null)
  const [state, setState] = useState<'idle' | 'opening' | 'loading'>('idle')
  /** Nothing answers on the port yet. */
  const [quiet, setQuiet] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const latest = useRef(0)

  const go = async (to: string) => {
    const target = parseAddress(to)
    if (!target) {
      latest.current++
      setState('idle')
      return setProblem('Enter a local address, like localhost:3000 or just 3000.')
    }
    const mine = ++latest.current
    setProblem(null)
    setQuiet(false)
    setState('opening')
    const shown = `localhost:${target.port}${target.path === '/' ? '' : target.path}`
    setAddress(shown)
    try {
      // A sandbox saved while idle takes a while to come back.
      const { url } = await api.post<{ url: string }>(`/tasks/${task.id}/preview`, { port: target.port }, { timeout: 180_000 })
      if (latest.current !== mine) return
      const base = url.replace(/\/$/, '')
      setPref(key, shown)
      setNav(null)
      setState('loading')
      setPage({ port: target.port, base, origin: new URL(url).origin, url: `${base}${target.path}` })
      setOpens((count) => count + 1)
    } catch (error) {
      if (latest.current !== mine) return
      setState('idle')
      setProblem(apiErrorMessage(error))
    }
  }

  // The link this was opened with, or where it was last.
  const first = useRef(false)
  useEffect(() => {
    if (first.current) return
    first.current = true
    const last = asked || getPref(key)
    if (last) void go(last)
  })

  // Android's Back goes back in the page first.
  const back = !!nav?.canGoBack
  useEffect(() => {
    if (!back) return
    const watch = BackHandler.addEventListener('hardwareBackPress', () => {
      view.current?.goBack()
      return true
    })
    return () => watch.remove()
  }, [back])

  /** The path a page of the preview is at; null on its way in, or on another site. */
  const pathOf = (url: string | undefined) => {
    if (!page || !url?.startsWith(page.origin)) return null
    const path = url.slice(page.origin.length)
    return path.startsWith('/__lunal/') ? null : path || '/'
  }
  const onNavigate = (next: WebViewNavigation) => {
    setNav(next)
    const path = pathOf(next.url)
    if (!page || editing || path === null) return
    const shown = `localhost:${page.port}${path === '/' ? '' : path}`
    setAddress(shown)
    setPref(key, shown)
  }
  const outside = () => {
    if (!page) return
    const path = pathOf(nav?.url)
    const elsewhere = nav?.url && /^https?:/i.test(nav.url) && !nav.url.startsWith(page.origin)
    void WebBrowser.openBrowserAsync(elsewhere ? nav.url : path === null ? page.url : `${page.base}${path}`)
  }

  const busy = state === 'opening' || (state === 'loading' && !quiet)
  const title = nav?.title && !quiet && !/^https?:/.test(nav.title) ? nav.title : 'Browser'
  const host = hostOf(address)
  return (
    <View style={[styles.fill, { backgroundColor: c.background }]}>
      <Stack.Screen options={{ title }} />
      <View style={[styles.bar, { backgroundColor: c.tray, borderColor: c.border }]}>
        <IconButton label="Back" ios="arrow.left" md="arrow_back" color={c.fgMuted} disabled={!page || !nav?.canGoBack} onPress={() => view.current?.goBack()} />
        <IconButton label="Forward" ios="arrow.right" md="arrow_forward" color={c.fgMuted} disabled={!page || !nav?.canGoForward} onPress={() => view.current?.goForward()} />
        <IconButton
          label={busy && page ? 'Stop' : 'Reload'}
          ios={busy && page ? 'xmark' : 'arrow.clockwise'}
          md={busy && page ? 'close' : 'refresh'}
          size={17}
          color={c.fgMuted}
          disabled={!page || state === 'opening'}
          onPress={() => {
            if (state === 'loading' && !quiet) {
              view.current?.stopLoading()
              return setState('idle')
            }
            haptics.press()
            // It's not on the screen after a failure: opened again.
            if (problem) return void go(address)
            setState('loading')
            view.current?.reload()
          }}
        />
        {/* The omnibox: a pill, the host bright and the rest dimmed until you tap in. */}
        <View style={[styles.omnibox, { backgroundColor: editing ? c.washStrong : c.wash, borderColor: editing ? c.borderStrong : 'transparent' }]}>
          <Icon ios={page ? 'info.circle' : 'globe'} md={page ? 'info' : 'language'} size={16} color={c.fgMuted} />
          <View style={styles.fill}>
            <TextInput
              value={address}
              onChangeText={setAddress}
              onFocus={() => setEditing(true)}
              onBlur={() => setEditing(false)}
              onSubmitEditing={() => void go(address)}
              placeholder="localhost:3000"
              placeholderTextColor={c.fgFaint}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              keyboardType="url"
              returnKeyType="go"
              selectTextOnFocus
              accessibilityLabel="Address"
              style={[styles.input, { color: editing || !address ? c.foreground : 'transparent' }]}
            />
            {!editing && !!address && (
              <View style={styles.shown} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Text numberOfLines={1} style={[styles.address, { color: c.foreground }]}>
                  {host}
                  <Text style={{ color: c.fgMuted }}>{address.slice(host.length)}</Text>
                </Text>
              </View>
            )}
          </View>
        </View>
        <IconButton label="Open in the phone's browser" ios={Platform.OS === 'ios' ? 'safari' : 'globe'} md="open_in_new" color={c.fgMuted} disabled={!page} onPress={outside} />
        {busy && (
          <View style={styles.track} pointerEvents="none">
            <Animated.View style={[styles.sweep, SWEEP, { backgroundColor: c.info }]} />
          </View>
        )}
      </View>

      <View style={styles.fill}>
        {page && !problem && (
          <WebView
            key={opens}
            ref={view}
            source={{ uri: page.url }}
            // The page is whatever runs in the sandbox: it opens web pages here, and nothing else on the phone.
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={({ url }) => /^(https?:|about:|blob:|data:)/i.test(url)}
            setSupportMultipleWindows={false}
            onNavigationStateChange={onNavigate}
            onLoadStart={() => setState('loading')}
            onLoadEnd={({ nativeEvent }) => {
              setState('idle')
              setQuiet(NOTHING.test(nativeEvent.title))
            }}
            onError={({ nativeEvent }) => {
              setState('idle')
              setProblem(nativeEvent.description || "The page didn't load.")
            }}
            onContentProcessDidTerminate={() => view.current?.reload()}
            allowsBackForwardNavigationGestures
            allowsInlineMediaPlayback
            pullToRefreshEnabled
            webviewDebuggingEnabled={__DEV__}
            style={styles.fill}
          />
        )}
        {(!page || problem || quiet) && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}>
            {state === 'opening' ? (
              <EmptyState ios="globe" md="language" title={`Opening ${host}`} line="A sandbox that was asleep takes a moment to wake up" />
            ) : problem ? (
              <EmptyState ios="globe" md="language" title={`Couldn’t open ${host}`} line={problem}>
                <View style={styles.actions}>
                  <Button small variant="secondary" label="Try again" onPress={() => void go(address)} />
                </View>
              </EmptyState>
            ) : (
              <EmptyState
                ios="globe"
                md="language"
                title={quiet && page ? `Nothing is running on port ${page.port}` : 'No page open'}
                line={quiet ? 'Start a dev server in the Terminal. The page opens here once it answers' : 'Start a dev server in the Terminal, then open its address above'}
              >
                <View style={styles.actions}>
                  <Button small variant="secondary" label="Terminal" icon={<Icon ios="terminal" md="terminal" size={15} color={c.foreground} />} onPress={() => router.push({ pathname: '/tasks/[id]/terminal', params: { id: task.id } })} />
                  {!page && <Button small label={`Open ${host}`} onPress={() => void go(address)} />}
                </View>
              </EmptyState>
            )}
          </View>
        )}
      </View>
    </View>
  )
}

/** Web's: along the edge, over and over, while something loads. */
const SWEEP = {
  animationName: { from: { left: '-25%' }, to: { left: '100%' } },
  animationDuration: '1.2s',
  animationTimingFunction: 'ease-in-out',
  animationIterationCount: 'infinite',
} as const

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  omnibox: { flex: 1, height: 36, flexDirection: 'row', alignItems: 'center', gap: 7, marginHorizontal: 5, paddingLeft: 10, paddingRight: 12, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  input: { height: 36, fontSize: 14.5, padding: 0, ...noFocusRing },
  shown: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  address: { fontSize: 14.5 },
  track: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, overflow: 'hidden' },
  sweep: { position: 'absolute', width: '25%', height: 2, borderRadius: 1 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
})
