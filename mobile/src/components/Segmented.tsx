import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { haptics } from '@/lib/feedback'
import { useColors } from '@/lib/theme'

/** Two to five choices side by side; the picked one is raised. */
export default function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T | ''
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const c = useColors()
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.track, { backgroundColor: c.washStrong }]}>
      {options.map((option) => {
        const on = option.value === value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => {
              if (on) return
              haptics.select()
              onChange(option.value)
            }}
            style={[styles.option, on && { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <Text numberOfLines={1} style={[styles.label, { color: on ? c.foreground : c.fgMuted }]}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', height: 36, borderRadius: 10, padding: 2 },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    paddingHorizontal: 6,
  },
  label: { fontSize: 14, fontWeight: '500' },
})
