import { Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { BackHandler, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { showActions } from '@/components/Sheet'
import BrowserTab from '@/components/tasks/BrowserTab'
import BrowserTabs from '@/components/tasks/BrowserTabs'
import WithSandbox from '@/components/tasks/WithSandbox'
import type { Task } from '@/hooks/useTasks'
import { changeTab, closeTab, newTabs, openTab, readTabs, showTab, writeTabs } from '@/lib/browserTabs'
import { haptics } from '@/lib/feedback'
import { parseAddress } from '@/lib/localAddress'
import { getPref, setPref } from '@/lib/prefs'
import { useColors } from '@/lib/theme'

/** The sandbox's own servers, seen from the phone: web's Browser, with its buttons down where a thumb is. */
export default function BrowserScreen() {
  return <WithSandbox>{(task) => <Browser key={task.id} task={task} />}</WithSandbox>
}

const newId = () => Math.random().toString(36).slice(2, 10)
/** A link's address as a tab shows it. */
const tidy = (address: string) => {
  const target = parseAddress(address)
  return target ? `localhost:${target.port}${target.path === '/' ? '' : target.path}` : ''
}

function Browser({ task }: { task: Task }) {
  const { address: asked } = useLocalSearchParams<{ address?: string }>()
  const c = useColors()
  const key = `lunal.tabs.${task.id}`
  // As they were, and the link this was opened with. `lunal.address` is from when there was one page.
  const [state, setState] = useState(() => {
    const last = readTabs(getPref(key)) ?? newTabs(newId(), getPref(`lunal.address.${task.id}`))
    const link = asked ? tidy(asked) : ''
    if (!link) return last
    return last.tabs.every((tab) => !tab.address) ? newTabs(newId(), link) : openTab(last, link, newId())
  })
  useEffect(() => setPref(key, writeTabs(state)), [key, state])
  const [icons, setIcons] = useState<Record<string, string>>({})
  const [choosing, setChoosing] = useState(false)
  const [focus, setFocus] = useState(0)
  const active = state.used[0]!
  const current = state.tabs.find((tab) => tab.id === active)

  const add = () => {
    haptics.press()
    setChoosing(false)
    setState(openTab(state, '', newId()))
    setFocus(focus + 1)
  }
  const close = (id: string) => {
    haptics.select()
    // The last one: a new tab instead, with nothing to choose from.
    if (state.tabs.length === 1) setChoosing(false)
    setState(closeTab(state, id, newId()))
  }
  const menu = () =>
    showActions(undefined, [
      { label: 'New tab', icon: <Icon ios="plus" md="add" color={c.fgMuted} />, onPress: add },
      { label: 'Close tab', icon: <Icon ios="xmark" md="close" color={c.fgMuted} />, onPress: () => close(active) },
    ])

  // Android's Back goes back to the page.
  useEffect(() => {
    if (!choosing) return
    const watch = BackHandler.addEventListener('hardwareBackPress', () => {
      setChoosing(false)
      return true
    })
    return () => watch.remove()
  }, [choosing])

  return (
    <View style={[styles.fill, { backgroundColor: c.background }]}>
      <Stack.Screen
        options={{
          title: choosing
            ? state.tabs.length === 1
              ? '1 tab'
              : `${state.tabs.length} tabs`
            : current?.title || (current?.address ? 'Browser' : 'New tab'),
        }}
      />
      <View
        style={styles.fill}
        accessibilityElementsHidden={choosing}
        importantForAccessibility={choosing ? 'no-hide-descendants' : 'auto'}
      >
        {state.tabs
          .filter((tab) => state.used.includes(tab.id))
          .map((tab) => (
            <BrowserTab
              key={tab.id}
              taskId={task.id}
              tab={tab}
              active={tab.id === active}
              icon={icons[tab.id]}
              count={state.tabs.length}
              focus={focus}
              onChange={(change) => setState((now) => changeTab(now, tab.id, change))}
              onIcon={(icon) => setIcons((now) => (now[tab.id] === icon ? now : { ...now, [tab.id]: icon }))}
              onOpen={(address) => setState((now) => openTab(now, address, newId()))}
              onTabs={() => setChoosing(true)}
              onTabsMenu={menu}
            />
          ))}
      </View>
      {choosing && (
        <BrowserTabs
          tabs={state.tabs}
          active={active}
          icons={icons}
          onShow={(id) => {
            haptics.select()
            setState(showTab(state, id))
            setChoosing(false)
          }}
          onClose={close}
          onCloseAll={() => {
            haptics.press()
            setState(newTabs(newId()))
            setChoosing(false)
          }}
          onNew={add}
          onDone={() => setChoosing(false)}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
