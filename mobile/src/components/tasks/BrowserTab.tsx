import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { type ComponentRef, useEffect, useRef, useState } from 'react'
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useKeyboardState } from 'react-native-keyboard-controller'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView, type WebViewNavigation } from 'react-native-webview'
import Button from '@/components/Button'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import DevtoolsPanel from '@/components/tasks/DevtoolsPanel'
import SiteIcon from '@/components/tasks/SiteIcon'
import { Text, TextInput } from '@/components/Text'
import { addressesFor, readAddresses, withAddress } from '@/lib/addresses'
import { api, apiErrorMessage } from '@/lib/api'
import { type BrowserTab as Tab, readIcon, TELL_ICON } from '@/lib/browserTabs'
import { type Devtools, readId, TELL_ID } from '@/lib/devtools'
import { haptics, notify } from '@/lib/feedback'
import { isLocalUrl, parseAddress } from '@/lib/localAddress'
import { getPref, usePref } from '@/lib/prefs'
import { noFocusRing, ROW_HEIGHT, useColors } from '@/lib/theme'

interface Page {
  port: number
  /** The preview's address, without a slash at its end: a path goes after it. */
  base: string
  /** Where its pages are, once open. */
  origin: string
  /** Where it was opened: what's gone to from there is the web view's own. */
  url: string
  devtools: Devtools | null
}

const hostOf = (address: string) => address.match(/^[^/?#]*/)?.[0] ?? address
/** The gateway's page while nothing answers. It tries again by itself every few seconds. */
const NOTHING = /^Nothing is running on port \d+$/

/** One tab of the Browser: its address, its page, its DevTools, and the buttons for them. It stays as it is while another is on the screen. */
export default function BrowserTab({
  taskId,
  tab,
  active,
  icon,
  count,
  focus,
  onChange,
  onIcon,
  onOpen,
  onTabs,
  onTabsMenu,
}: {
  taskId: string
  tab: Tab
  active: boolean
  icon?: string
  /** How many tabs there are. */
  count: number
  /** Bumped to type an address in a new tab. */
  focus: number
  onChange: (change: Partial<Omit<Tab, 'id'>>) => void
  onIcon: (icon: string) => void
  /** Another tab, for a link that asks for one. */
  onOpen: (address: string) => void
  onTabs: () => void
  onTabsMenu: () => void
}) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const view = useRef<WebView<object>>(null)
  const field = useRef<ComponentRef<typeof TextInput>>(null)
  const [address, setAddress] = useState(tab.address)
  const [page, setPage] = useState<Page | null>(null)
  /** Bumped to open the page anew. */
  const [opens, setOpens] = useState(0)
  const [nav, setNav] = useState<Pick<WebViewNavigation, 'canGoBack' | 'canGoForward' | 'url' | 'title'> | null>(null)
  const [state, setState] = useState<'idle' | 'opening' | 'loading'>('idle')
  /** Nothing answers on the port yet. */
  const [quiet, setQuiet] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  /** What the address was before it was typed over: back to it when that's given up. */
  const settled = useRef(address)
  const [saved, setSaved] = usePref(`lunal.addresses.${taskId}`)
  const [tools, setTools] = useState(false)
  /** The keyboard is up for DevTools, which is under it. */
  const [toolsFocused, setToolsFocused] = useState(false)
  /** Which page DevTools is for, as the page says once it has loaded. */
  const [pageId, setPageId] = useState<string | null | undefined>(undefined)
  const keyboard = useKeyboardState((shown) => (shown.isVisible ? shown.height : 0))
  const room = useSharedValue(0)
  const latest = useRef(0)

  const go = async (to: string) => {
    const target = parseAddress(to)
    // The page that's open stays.
    if (!target) return notify('Not a local address', 'Enter a port or an address in the sandbox, like 3000 or localhost:3000/docs.')
    const mine = ++latest.current
    setProblem(null)
    setQuiet(false)
    setState('opening')
    const shown = `localhost:${target.port}${target.path === '/' ? '' : target.path}`
    settled.current = shown
    setAddress(shown)
    onChange({ address: shown, title: '' })
    onIcon('')
    try {
      // A sandbox saved while idle takes a while to come back.
      const { url, devtools } = await api.post<{ url: string; devtools?: Devtools | null }>(
        `/tasks/${taskId}/preview`,
        { port: target.port },
        { timeout: 180_000 },
      )
      if (latest.current !== mine) return
      const base = url.replace(/\/$/, '')
      setSaved(JSON.stringify(withAddress(readAddresses(getPref(`lunal.addresses.${taskId}`)), shown)))
      setNav(null)
      setPageId(undefined)
      setState('loading')
      setPage({ port: target.port, base, origin: new URL(url).origin, url: `${base}${target.path}`, devtools: devtools ?? null })
      setOpens((count) => count + 1)
    } catch (error) {
      if (latest.current !== mine) return
      setState('idle')
      setProblem(apiErrorMessage(error))
    }
  }

  // Where it was last, or the link it was opened for.
  const first = useRef(false)
  useEffect(() => {
    if (first.current) return
    first.current = true
    if (tab.address) void go(tab.address)
  })
  const blank = !tab.address
  useEffect(() => {
    if (focus && active && blank) field.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when asked to
  }, [focus])

  // The phone may end a page that isn't on the screen, for its memory: loaded again once it's back.
  const ended = useRef(false)
  useEffect(() => {
    if (!active || !ended.current) return
    ended.current = false
    view.current?.reload()
  }, [active])

  const live = !!page && !problem && !quiet
  const toolsOpen = active && tools && live && !!page.devtools
  // Android's Back shuts DevTools, then goes back in the page, before it leaves.
  const back = !!nav?.canGoBack
  useEffect(() => {
    if (!active || (!back && !toolsOpen)) return
    const watch = BackHandler.addEventListener('hardwareBackPress', () => {
      if (toolsOpen) setTools(false)
      else view.current?.goBack()
      return true
    })
    return () => watch.remove()
  }, [active, back, toolsOpen])

  /** The path a page of the preview is at; null on its way in, or on another site. */
  const pathOf = (url: string | undefined) => {
    if (!page || !url?.startsWith(page.origin)) return null
    const path = url.slice(page.origin.length)
    // Another port can start with this one's digits.
    if (path.startsWith('/__lunal/') || (path && !/^[/?#]/.test(path))) return null
    return path || '/'
  }
  const onNavigate = (next: WebViewNavigation) => {
    setNav(next)
    const path = pathOf(next.url)
    if (!page || path === null) return
    const shown = `localhost:${page.port}${path === '/' ? '' : path}`
    settled.current = shown
    if (!editing) setAddress(shown)
    // On its way in a page has its address for a title.
    onChange({ address: shown, ...(next.title && !/^https?:/.test(next.title) && !NOTHING.test(next.title) ? { title: next.title } : {}) })
  }
  const outside = () => {
    if (!page) return
    const path = pathOf(nav?.url)
    const elsewhere = nav?.url && /^https?:/i.test(nav.url) && !nav.url.startsWith(page.origin)
    void WebBrowser.openBrowserAsync(elsewhere ? nav.url : path === null ? page.url : `${page.base}${path}`)
  }

  const busy = state === 'opening' || (state === 'loading' && !quiet)
  const host = hostOf(address)
  const stoppable = busy && !!page && state !== 'opening'
  const reload = () => {
    haptics.press()
    // It's not on the screen after a failure: opened again.
    if (problem) return void go(address)
    setState('loading')
    view.current?.reload()
  }
  const toggleTools = () => {
    haptics.select()
    setToolsFocused(false)
    setTools(!tools)
  }
  const terminal = () => router.push({ pathname: '/tasks/[id]/terminal', params: { id: taskId } })
  const pick = (to: string) => {
    haptics.press()
    void go(to)
    Keyboard.dismiss()
  }
  /** A link that asks for a window: another tab, or the phone's browser for another site. */
  const openWindow = (url: string) => {
    const path = pathOf(url)
    if (page && path !== null) onOpen(`localhost:${page.port}${path === '/' ? '' : path}`)
    else if (isLocalUrl(url)) onOpen(url.replace(/^https?:\/\//i, '').replace(/^[^:]*(?=:\d)/, 'localhost'))
    else if (/^https?:/i.test(url)) void WebBrowser.openBrowserAsync(url)
  }
  const toolsTyping = toolsOpen && toolsFocused && keyboard > 0
  return (
    <View
      pointerEvents={active ? 'auto' : 'none'}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      // Not taken off the screen, only not seen: a page without a size would lay itself out anew.
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: c.background, paddingBottom: toolsTyping ? keyboard : 0, opacity: active ? 1 : 0, zIndex: active ? 1 : 0 },
      ]}
    >
      <View style={[styles.bar, { borderColor: c.border }]}>
        {/* The omnibox: the host bright and the rest dimmed until you tap in. */}
        <View
          style={[styles.omnibox, { backgroundColor: editing ? c.washStrong : c.wash, borderColor: editing ? c.borderStrong : c.border }]}
        >
          <SiteIcon icon={page ? icon : undefined} size={18} />
          <View style={styles.fill}>
            <TextInput
              ref={field}
              value={address}
              onChangeText={setAddress}
              onFocus={() => {
                setToolsFocused(false)
                setEditing(true)
              }}
              onBlur={() => {
                setEditing(false)
                setAddress(settled.current)
              }}
              onSubmitEditing={() => void go(address)}
              placeholder="Port or address, like 3000"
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
          {editing ? (
            address ? (
              <IconButton label="Clear" ios="xmark.circle.fill" md="cancel" size={17} color={c.fgSubtle} onPress={() => setAddress('')} />
            ) : null
          ) : (
            <IconButton
              label={stoppable ? 'Stop' : 'Reload'}
              ios={stoppable ? 'xmark' : 'arrow.clockwise'}
              md={stoppable ? 'close' : 'refresh'}
              size={18}
              disabled={!page || state === 'opening'}
              onPress={() => {
                if (!stoppable) return reload()
                view.current?.stopLoading()
                setState('idle')
              }}
            />
          )}
        </View>
        {editing && (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => Keyboard.dismiss()}
            style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.6 }]}
          >
            <Text style={[styles.cancelText, { color: c.foreground }]}>Cancel</Text>
          </Pressable>
        )}
        {busy && (
          <View style={styles.track} pointerEvents="none">
            <Animated.View style={[styles.sweep, SWEEP, { backgroundColor: c.info }]} />
          </View>
        )}
      </View>

      <View
        style={styles.fill}
        onLayout={(event) => {
          room.value = event.nativeEvent.layout.height
        }}
      >
        <View style={styles.fill}>
          {page && !problem && (
            <WebView
              key={opens}
              ref={view}
              source={{ uri: page.url }}
              // The page is whatever runs in the sandbox: it opens web pages here, and nothing else on the phone.
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={({ url }) => /^(https?:|about:|blob:|data:)/i.test(url)}
              setSupportMultipleWindows
              onOpenWindow={({ nativeEvent }) => openWindow(nativeEvent.targetUrl)}
              onNavigationStateChange={onNavigate}
              injectedJavaScript={`${TELL_ID}\n${TELL_ICON}`}
              onMessage={({ nativeEvent }) => {
                const id = readId(nativeEvent.data)
                if (id !== undefined) return setPageId(id)
                const found = readIcon(nativeEvent.data)
                if (found) onIcon(found)
              }}
              onLoadStart={() => setState('loading')}
              onLoadEnd={({ nativeEvent }) => {
                setState('idle')
                setQuiet(NOTHING.test(nativeEvent.title))
              }}
              onError={({ nativeEvent }) => {
                setState('idle')
                setProblem(nativeEvent.description || "The page didn't load.")
              }}
              onContentProcessDidTerminate={() => {
                if (active) view.current?.reload()
                else ended.current = true
              }}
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
                <EmptyState
                  ios="globe"
                  md="language"
                  title={`Opening ${host}`}
                  line="A sandbox that was asleep takes a moment to wake up"
                />
              ) : problem ? (
                <EmptyState ios="globe" md="language" title={`Couldn’t open ${host}`} line={problem}>
                  <View style={styles.actions}>
                    <Button small variant="secondary" label="Try again" onPress={() => void go(address)} />
                  </View>
                </EmptyState>
              ) : quiet && page ? (
                <EmptyState
                  ios="globe"
                  md="language"
                  title={`Nothing is running on port ${page.port}`}
                  line="Start a dev server in the Terminal. The page opens here once it answers"
                >
                  <View style={styles.actions}>
                    <Button
                      small
                      variant="secondary"
                      label="Terminal"
                      icon={<Icon ios="terminal" md="terminal" size={15} color={c.foreground} />}
                      onPress={terminal}
                    />
                  </View>
                </EmptyState>
              ) : (
                <Addresses recent={readAddresses(saved)} typed="" bottom={24} onPick={pick} onTerminal={terminal} />
              )}
            </View>
          )}
          {editing && (
            <Addresses recent={readAddresses(saved)} typed={address === settled.current ? '' : address} bottom={keyboard} onPick={pick} />
          )}
        </View>
        {toolsOpen && page.devtools && (
          <DevtoolsPanel
            devtools={page.devtools}
            pageId={pageId}
            room={room}
            typing={toolsTyping}
            onTyping={setToolsFocused}
            onReload={reload}
            onClose={() => setTools(false)}
          />
        )}
      </View>

      {!toolsTyping && (
        <View style={[styles.tools, { borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 7) }]}>
          <IconButton
            label="Back"
            ios="chevron.left"
            md="arrow_back"
            size={20}
            disabled={!page || !nav?.canGoBack}
            onPress={() => view.current?.goBack()}
          />
          <IconButton
            label="Forward"
            ios="chevron.right"
            md="arrow_forward"
            size={20}
            disabled={!page || !nav?.canGoForward}
            onPress={() => view.current?.goForward()}
          />
          <IconButton
            label={toolsOpen ? 'Close DevTools' : 'DevTools'}
            ios="ladybug"
            md="bug_report"
            size={20}
            on={toolsOpen}
            disabled={!live || !page.devtools}
            onPress={toggleTools}
          />
          <IconButton
            label="Open in the phone's browser"
            ios={Platform.OS === 'ios' ? 'safari' : 'globe'}
            md="open_in_new"
            size={20}
            disabled={!page}
            onPress={outside}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Tabs, ${count} open`}
            hitSlop={4}
            onPress={() => {
              haptics.select()
              Keyboard.dismiss()
              onTabs()
            }}
            onLongPress={() => {
              haptics.press()
              Keyboard.dismiss()
              onTabsMenu()
            }}
            style={({ pressed }) => [styles.tabs, pressed && { backgroundColor: c.washStrong }]}
          >
            <View style={[styles.count, { borderColor: c.fgMuted }]}>
              <Text style={[styles.countText, { color: c.fgMuted }]}>{count > 99 ? '99' : count}</Text>
            </View>
          </Pressable>
        </View>
      )}
    </View>
  )
}

/** A new tab, and over the page while the address is typed: what was open before, and where servers usually are. */
function Addresses({
  recent,
  typed,
  bottom,
  onPick,
  onTerminal,
}: {
  recent: string[]
  typed: string
  bottom: number
  onPick: (address: string) => void
  /** On a new tab: there may be no server to open yet. */
  onTerminal?: () => void
}) {
  const c = useColors()
  const found = addressesFor(recent, typed)
  const group = (title: string, addresses: string[], ios: Parameters<typeof Icon>[0]['ios'], md: Parameters<typeof Icon>[0]['md']) =>
    addresses.length > 0 && (
      <View>
        <Text style={[styles.group, { color: c.fgMuted }]}>{title}</Text>
        {addresses.map((address) => {
          const host = hostOf(address)
          return (
            <Pressable
              key={address}
              accessibilityRole="button"
              accessibilityLabel={`Open ${address}`}
              onPress={() => onPick(address)}
              style={({ pressed }) => [styles.pick, pressed && { backgroundColor: c.wash }]}
            >
              <Icon ios={ios} md={md} size={17} color={c.fgSubtle} />
              <Text numberOfLines={1} style={[styles.pickText, { color: c.foreground }]}>
                {host}
                <Text style={{ color: c.fgMuted }}>{address.slice(host.length)}</Text>
              </Text>
            </Pressable>
          )
        })}
      </View>
    )
  return (
    <ScrollView
      keyboardShouldPersistTaps="always"
      style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}
      contentContainerStyle={{ paddingTop: 4, paddingBottom: bottom }}
    >
      {group('Recent', found.recent, 'clock', 'history')}
      {group('Usual ports', found.usual, 'globe', 'language')}
      {onTerminal && (
        <View>
          <Text style={[styles.group, { color: c.fgMuted }]}>No server yet?</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onTerminal}
            style={({ pressed }) => [styles.pick, pressed && { backgroundColor: c.wash }]}
          >
            <Icon ios="terminal" md="terminal" size={17} color={c.fgSubtle} />
            <Text style={[styles.pickText, { color: c.foreground }]}>Start one in the Terminal</Text>
            <Icon ios="chevron.right" md="chevron_right" size={14} color={c.fgFaint} />
          </Pressable>
        </View>
      )}
    </ScrollView>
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
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  omnibox: {
    flex: 1,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 13,
    paddingRight: 5,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: { height: 44, fontSize: 16, padding: 0, ...noFocusRing },
  shown: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  address: { fontSize: 16 },
  track: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, overflow: 'hidden' },
  sweep: { position: 'absolute', width: '25%', height: 2, borderRadius: 1 },
  cancel: { height: 46, justifyContent: 'center' },
  cancelText: { fontSize: 15 },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabs: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  count: {
    minWidth: 22,
    height: 22,
    borderRadius: 6.5,
    borderWidth: 1.75,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  countText: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
  group: { fontSize: 13, fontWeight: '500', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  pick: { minHeight: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  pickText: { flex: 1, fontSize: 15 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
})
