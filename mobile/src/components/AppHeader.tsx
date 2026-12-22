import { useNavigation } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { useColors } from '@/lib/theme'

/**
 * The bar over every signed-in screen: the menu button (opens the sidebar), the
 * title, and what a screen puts on the right.
 */
export default function AppHeader({ title, right }: { title?: string; right?: ReactNode }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  // Inside the drawer, the screen's navigation can open it.
  const navigation = useNavigation<{ openDrawer: () => void }>()
  return (
    <View style={[styles.bar, { paddingTop: insets.top, backgroundColor: c.background }]}>
      <View style={styles.row}>
        <HeaderButton label="Open sidebar" onPress={() => navigation.openDrawer()}>
          <Icon ios="line.3.horizontal" md="menu" size={22} color={c.foreground} />
        </HeaderButton>
        <View style={styles.titles}>
          {title ? (
            <Text numberOfLines={1} accessibilityRole="header" style={[styles.title, { color: c.foreground }]}>
              {title}
            </Text>
          ) : null}
        </View>
        {/* As wide as the menu button, so the title stays in the middle. */}
        {right ?? <View style={styles.button} />}
      </View>
    </View>
  )
}

export function HeaderButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: c.washStrong }]}
    >
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: {},
  row: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 4 },
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
})
