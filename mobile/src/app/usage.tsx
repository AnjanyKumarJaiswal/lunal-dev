import { StyleSheet, View } from 'react-native'
import BottomSheet, { SheetScroll } from '@/components/BottomSheet'
import Limits, { limitsAge, planName } from '@/components/Limits'
import Logo from '@/components/Logo'
import { Text } from '@/components/Text'
import { useHarnesses } from '@/hooks/useHarnesses'
import { useColors } from '@/lib/theme'

/** How much of each connected agent account's limits is used, in a sheet from the gauge. */
export default function Usage() {
  const c = useColors()
  const { harnesses } = useHarnesses()
  const connected = harnesses.filter((h) => !h.disabled)
  return (
    <BottomSheet title="Usage">
      <SheetScroll contentContainerStyle={styles.sheet}>
        {connected.map((h, i) => (
          <View key={h.id} style={[styles.account, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
            <View style={styles.head}>
              <Logo id={h.agent} size={18} />
              <Text numberOfLines={1} style={[styles.name, { color: c.foreground }]}>
                {h.label}
              </Text>
              <Text style={[styles.small, { color: c.fgSubtle }]}>
                {[h.limits?.plan && planName(h.limits.plan), h.limits && limitsAge(h.limits)].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {h.limits ? (
              <Limits limits={h.limits} />
            ) : (
              <Text style={[styles.small, { color: c.fgSubtle }]}>No usage yet: it shows after its first task.</Text>
            )}
          </View>
        ))}
      </SheetScroll>
    </BottomSheet>
  )
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: 12 },
  account: { gap: 12, paddingVertical: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { flex: 1, fontSize: 15, fontWeight: '500' },
  small: { fontSize: 13 },
})
