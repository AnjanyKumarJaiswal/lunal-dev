import { type ReactNode, useState } from 'react'
import { StyleSheet, type TextInputProps, View } from 'react-native'
import { Text, TextInput } from '@/components/Text'
import { monoFont, noFocusRing, useColors } from '@/lib/theme'

type Props = TextInputProps & {
  label: string
  /** Keys, paths, commands. */
  mono?: boolean
  /** A line under it. */
  hint?: string
  error?: string | null
  optional?: boolean
  /** Inside the field at its right (show or hide a key). */
  right?: ReactNode
}

/** A labelled 44px field: 16px text, a wash fill, a hairline that strengthens while focused (design.md 5.5). */
export default function TextField({ label, mono, hint, error, optional, right, style, onFocus, onBlur, ...input }: Props) {
  const c = useColors()
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.fgMuted }]}>
        {label}
        {optional ? <Text style={{ color: c.fgFaint, fontWeight: '400' }}> (optional)</Text> : null}
      </Text>
      <View>
        <TextInput
          placeholderTextColor={c.fgFaint}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={label}
          onFocus={(e) => {
            setFocused(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            onBlur?.(e)
          }}
          style={[
            styles.input,
            mono && styles.mono,
            !!right && styles.withRight,
            input.multiline && styles.multiline,
            { color: c.foreground, backgroundColor: c.wash, borderColor: focused ? c.borderFocus : c.border },
            style,
          ]}
          {...input}
        />
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.hint, { color: c.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: c.fgSubtle }]}>{hint}</Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500' },
  mono: { fontFamily: monoFont, fontSize: 14.5 },
  multiline: { height: undefined, minHeight: 96, paddingTop: 11, paddingBottom: 11, textAlignVertical: 'top' },
  withRight: { paddingRight: 46 },
  right: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center' },
  hint: { fontSize: 12.5, lineHeight: 17 },
  input: { height: 44, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, fontSize: 16, ...noFocusRing },
})
