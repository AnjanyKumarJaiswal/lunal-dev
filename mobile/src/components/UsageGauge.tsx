import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { useUsageAlert } from '@/hooks/useUsageAlert'
import { useColors } from '@/lib/theme'

/** A gauge that opens how much of each agent account's limits is used; a dot when one is nearly out. */
export default function UsageGauge() {
  const c = useColors()
  const { any, alert } = useUsageAlert()
  if (!any) return null
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={alert ? 'Agent usage, near a limit' : 'Agent usage'}
      hitSlop={8}
      onPress={() => router.push('/usage')}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: c.washStrong }]}
    >
      <Icon ios="gauge.with.needle" md="speed" size={17} color={c.fgMuted} />
      {alert && <View style={[styles.dot, { backgroundColor: c[alert] }]} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 5, right: 5, width: 6, height: 6, borderRadius: 3 },
})
