import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native'
import { useColors } from '@/lib/theme'

type Props = TextInputProps & { label: string }

export default function TextField({ label, style, ...input }: Props) {
  const c = useColors()
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.fgMuted }]}>{label}</Text>
      <TextInput
        placeholderTextColor={c.fgFaint}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
        style={[styles.input, { color: c.foreground, backgroundColor: c.wash, borderColor: c.border }, style]}
        {...input}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500' },
  input: { height: 44, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, fontSize: 15 },
})
