import { router, Stack, useLocalSearchParams } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useRef, useState } from 'react'
import { BackHandler, Platform, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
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

/** Where dev servers usually are. */
const USUAL = ['3000', '5173', '8080']

/** The sandbox's own servers, seen from the phone. */
export default function BrowserScreen() {
  return <WithSandbox>{(task) => <Browser key={task.id} task={task} />}</WithSandbox>
}

interface Page {
  port: number
  /** The preview's address, without a slash at its end. */
  origin: string
  /** Where it was opened: what's gone to from there is the web view's own. */
  url: string
}

function Browser({ task }: { task: Task }) {
  const { address: asked } = useLocalSearchParams<{ address?: string }>()
  const c = useColors()
  const insets = useSafeAreaInsets()
  const view = useRef<WebView<object>>(null)
  const key = `lunal.address.${task.id}`
  const [address, setAddress] = useState(() => asked ?? getPref(key))
  const [page, setPage] = useState<Page | null>(null)
  const [nav, setNav] = useState<Pick<WebViewNavigation, 'canGoBack' | 'canGoForward' | 'url' | 'title'> | null>(null)
  const [state, setState] = useState<'idle' | 'opening' | 'loading'>('idle')
  const [progress, setProgress] = useState(0)
  const [problem, setProblem] = useState<string | null>(null)
  const typing = useRef(false)
  const latest = useRef(0)

  const go = async (to: string) => {
    const target = parseAddress(to)
    if (!target) return setProblem('Only servers in the sandbox open here: type a port, like 3000 or localhost:3000/docs.')
    const mine = ++latest.current
    setProblem(null)
    setState('opening')
    try {
      // A sandbox saved while idle takes a while to come back.
      const { url } = await api.post<{ url: string }>(`/tasks/${task.id}/preview`, { port: target.port }, { timeout: 180_000 })
      if (latest.current !== mine) return
      const origin = url.replace(/\/$/, '')
      const shown = `localhost:${target.port}${target.path === '/' ? '' : target.path}`
      setAddress(shown)
      setPref(key, shown)
      setNav(null)
      setState('loading')
      setProgress(0)
      setPage({ port: target.port, origin, url: `${origin}${target.path}` })
      // The same address again.
      if (page?.url === `${origin}${target.path}`) view.current?.reload()
    } catch (error) {
      if (latest.current !== mine) return
      setState('idle')
      setProblem(apiErrorMessage(error))
    }
  }

  // The link this was opened with, or where it was last.
  const first = useRef(false)
  useEffect(() => {
    if (first.current || !address) return
    first.current = true
    void go(address)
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

  const onNavigate = (next: WebViewNavigation) => {
    setNav(next)
    if (!page || typing.current || !next.url.startsWith(page.origin)) return
    const path = next.url.slice(page.origin.length)
    const shown = `localhost:${page.port}${path === '/' ? '' : path}`
    setAddress(shown)
    setPref(key, shown)
  }

  return (
    <View style={[styles.fill, { backgroundColor: c.background }]}>
      <Stack.Screen options={{ title: nav?.title && !nav.title.startsWith('http') ? nav.title : 'Browser' }} />
      <View style={[styles.address, { backgroundColor: c.wash, borderColor: c.border }]}>
        <Icon ios="globe" md="language" size={16} color={c.fgSubtle} />
        <TextInput
          value={address}
          onChangeText={setAddress}
          onFocus={() => (typing.current = true)}
          onBlur={() => (typing.current = false)}
          onSubmitEditing={() => void go(address)}
          placeholder="Port, like localhost:3000"
          placeholderTextColor={c.fgFaint}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          keyboardType="url"
          returnKeyType="go"
          selectTextOnFocus
          accessibilityLabel="Address"
          style={[styles.input, { color: c.foreground }]}
        />
        {page && (
          <IconButton
            label={state === 'loading' ? 'Stop' : 'Reload'}
            ios={state === 'loading' ? 'xmark' : 'arrow.clockwise'}
            md={state === 'loading' ? 'close' : 'refresh'}
            size={15}
            onPress={() => {
              if (state === 'loading') {
                view.current?.stopLoading()
                return setState('idle')
              }
              haptics.press()
              setProblem(null)
              setState('loading')
              view.current?.reload()
            }}
          />
        )}
      </View>
      <View style={styles.track}>{state === 'loading' && <View style={[styles.bar, { backgroundColor: c.accent, width: `${Math.max(8, progress * 100)}%` }]} />}</View>

      <View style={styles.fill}>
        {page && !problem && (
          <WebView
            ref={view}
            source={{ uri: page.url }}
            // The page is whatever runs in the sandbox: it opens web pages here, and nothing else on the phone.
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={({ url }) => /^(https?:|about:|blob:|data:)/i.test(url)}
            setSupportMultipleWindows={false}
            onNavigationStateChange={onNavigate}
            onLoadStart={() => setState('loading')}
            onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
            onLoadEnd={() => setState('idle')}
            onError={({ nativeEvent }) => setProblem(nativeEvent.description || "The page didn't load.")}
            onContentProcessDidTerminate={() => view.current?.reload()}
            allowsBackForwardNavigationGestures
            allowsInlineMediaPlayback
            pullToRefreshEnabled
            webviewDebuggingEnabled={__DEV__}
            style={styles.fill}
          />
        )}
        {problem ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}>
            <EmptyState ios="exclamationmark.circle" md="error" title="Couldn't open it" line={problem}>
              <View style={styles.retry}>
                <Button label="Try again" variant="secondary" onPress={() => void go(address)} />
              </View>
            </EmptyState>
          </View>
        ) : (
          !page &&
          (state === 'opening' ? (
            <EmptyState ios="globe" md="language" title="Opening…" line={address} />
          ) : (
            <EmptyState ios="globe" md="language" title="Open a server" line="See what's running in the sandbox, by its port.">
              <View style={styles.usual}>
                {USUAL.map((port) => (
                  <Button key={port} small variant="secondary" label={port} onPress={() => void go(port)} />
                ))}
              </View>
            </EmptyState>
          ))
        )}
      </View>

      {page && (
        <View style={[styles.tools, { borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 6) }]}>
          <IconButton label="Back" ios="chevron.left" md="arrow_back" size={20} color={c.foreground} disabled={!nav?.canGoBack} onPress={() => view.current?.goBack()} />
          <IconButton label="Forward" ios="chevron.right" md="arrow_forward" size={20} color={c.foreground} disabled={!nav?.canGoForward} onPress={() => view.current?.goForward()} />
          <Text numberOfLines={1} style={[styles.where, { color: c.fgSubtle }]}>
            {state === 'opening' ? 'Opening…' : ''}
          </Text>
          <IconButton
            label="Open in the phone's browser"
            ios={Platform.OS === 'ios' ? 'safari' : 'globe'}
            md="open_in_new"
            size={20}
            color={c.foreground}
            onPress={() => void WebBrowser.openBrowserAsync(nav?.url && /^https?:/i.test(nav.url) ? nav.url : page.url)}
          />
          <IconButton label="Terminal" ios="terminal" md="terminal" size={19} color={c.foreground} onPress={() => router.push({ pathname: '/tasks/[id]/terminal', params: { id: task.id } })} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  address: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 4, marginBottom: 6, paddingLeft: 12, paddingRight: 2, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, height: '100%', fontSize: 15, paddingVertical: 0, ...noFocusRing },
  track: { height: 2 },
  bar: { height: 2, borderRadius: 1 },
  retry: { marginTop: 12, minWidth: 140 },
  usual: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 6, paddingHorizontal: 14, borderTopWidth: StyleSheet.hairlineWidth },
  where: { flex: 1, textAlign: 'center', fontSize: 13 },
})
