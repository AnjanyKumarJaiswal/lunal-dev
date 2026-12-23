import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import SiteIcon from '@/components/tasks/SiteIcon'
import { Text } from '@/components/Text'
import type { BrowserTab } from '@/lib/browserTabs'
import { useColors } from '@/lib/theme'

const GAP = 12
const SIDE = 16

/** Every open tab of the Browser as a card, over the page. */
export default function BrowserTabs({
  tabs,
  active,
  icons,
  onShow,
  onClose,
  onCloseAll,
  onNew,
  onDone,
}: {
  tabs: BrowserTab[]
  active: string
  icons: Record<string, string>
  onShow: (id: string) => void
  onClose: (id: string) => void
  onCloseAll: () => void
  onNew: () => void
  onDone: () => void
}) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const width = (useWindowDimensions().width - SIDE * 2 - GAP) / 2
  return (
    <Animated.View
      entering={FadeIn.duration(140)}
      exiting={FadeOut.duration(120)}
      style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}
    >
      <ScrollView style={styles.fill} contentContainerStyle={styles.grid}>
        {tabs.map((tab) => {
          const name = tab.title || tab.address || 'New tab'
          const on = tab.id === active
          return (
            <Animated.View key={tab.id} layout={LinearTransition.duration(200)} exiting={FadeOut.duration(120)} style={{ width }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={name}
                accessibilityState={{ selected: on }}
                onPress={() => onShow(tab.id)}
                style={({ pressed }) => [
                  styles.card,
                  { backgroundColor: pressed ? c.washStrong : c.surface, borderColor: on ? c.foreground : c.border },
                ]}
              >
                <View style={[styles.site, { backgroundColor: c.wash }]}>
                  {tab.address ? <SiteIcon icon={icons[tab.id]} size={22} /> : <Icon ios="plus" md="add" size={20} color={c.fgMuted} />}
                </View>
                <View style={styles.words}>
                  <Text numberOfLines={2} style={[styles.title, { color: c.foreground }]}>
                    {name}
                  </Text>
                  {!!tab.title && (
                    <Text numberOfLines={1} style={[styles.address, { color: c.fgMuted }]}>
                      {tab.address}
                    </Text>
                  )}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Close ${name}`}
                hitSlop={8}
                onPress={() => onClose(tab.id)}
                style={({ pressed }) => [styles.close, { backgroundColor: pressed ? c.washStrong : c.wash }]}
              >
                <Icon ios="xmark" md="close" size={12} color={c.fgMuted} />
              </Pressable>
            </Animated.View>
          )
        })}
      </ScrollView>
      <View style={[styles.bar, { borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 7) }]}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onCloseAll}
          style={({ pressed }) => [styles.side, pressed && { opacity: 0.6 }]}
        >
          <Text style={[styles.action, { color: c.fgMuted }]}>Close all</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New tab"
          hitSlop={6}
          onPress={onNew}
          style={({ pressed }) => [styles.add, { backgroundColor: c.foreground }, pressed && { opacity: 0.8 }]}
        >
          <Icon ios="plus" md="add" size={20} color={c.background} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onDone}
          style={({ pressed }) => [styles.side, styles.right, pressed && { opacity: 0.6 }]}
        >
          <Text style={[styles.action, styles.strong, { color: c.foreground }]}>Done</Text>
        </Pressable>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: SIDE, paddingTop: 12, paddingBottom: 20 },
  card: { height: 148, justifyContent: 'space-between', borderRadius: 16, borderWidth: 1, padding: 14 },
  site: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  words: { gap: 3 },
  title: { fontSize: 14.5, lineHeight: 19, fontWeight: '500' },
  address: { fontSize: 12.5 },
  close: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 7, borderTopWidth: StyleSheet.hairlineWidth },
  side: { flex: 1, height: 40, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
  action: { fontSize: 15 },
  strong: { fontWeight: '600' },
  add: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
})
