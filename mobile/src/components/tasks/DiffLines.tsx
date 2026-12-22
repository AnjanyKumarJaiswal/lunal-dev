import { memo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { monoFont, useColors } from '@/lib/theme'

/** A unified diff, colored, scrolling sideways. A long one shows its start. */
export const DiffLines = memo(function DiffLines({ diff, limit = 400 }: { diff: string; limit?: number }) {
  const c = useColors()
  const lines = diff.trimEnd().split('\n')
  // Lines of the same kind next to each other are drawn as one text: far fewer views than one a line.
  const groups: { kind: '+' | '-' | '@' | ' '; text: string }[] = []
  for (const line of lines.slice(0, limit)) {
    if (/^(---|\+\+\+|diff |index )/.test(line)) continue
    const kind = line.startsWith('@@') ? '@' : line.startsWith('+') ? '+' : line.startsWith('-') ? '-' : ' '
    const last = groups.at(-1)
    if (last?.kind === kind) last.text += `\n${line}`
    else groups.push({ kind, text: line })
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wide}>
      <View style={styles.lines}>
        {groups.map((group, i) => (
          <Text
            key={i}
            selectable
            style={[
              styles.text,
              { color: c.fgMuted },
              group.kind === '+' && { backgroundColor: c.successSoft, color: c.success },
              group.kind === '-' && { backgroundColor: c.dangerSoft, color: c.danger },
              group.kind === '@' && { color: c.fgFaint },
            ]}
          >
            {group.text}
          </Text>
        ))}
        {lines.length > limit && <Text style={[styles.text, { color: c.fgFaint }]}>… {lines.length - limit} more lines</Text>}
      </View>
    </ScrollView>
  )
})

const styles = StyleSheet.create({
  wide: { minWidth: '100%' },
  lines: { minWidth: '100%', paddingVertical: 6 },
  text: { fontFamily: monoFont, fontSize: 11.5, lineHeight: 18, paddingHorizontal: 12 },
})
