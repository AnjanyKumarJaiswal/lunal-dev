import { memo, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { type languageOf, pieces, type Tone } from '@/lib/highlight'
import { type Colors, monoFont, useColors } from '@/lib/theme'

/*
 * A line of code: its number, then its text, colored and wrapped to the screen.
 * Lists of them are virtual, so only the lines in view are split and drawn.
 */

const TONES: Record<Tone, keyof Colors> = {
  plain: 'foreground',
  comment: 'fgSubtle',
  string: 'success',
  number: 'warning',
  keyword: 'info',
}

/** Past this a line is a bundle or data: its start says enough, and laying it all out would stall the list. */
const MAX_LINE = 2000

/** How wide the numbers are, for the highest of them. */
export const gutterFor = (last: number) => String(Math.max(last, 10)).length * 6.8 + 8

export const CodeLine = memo(function CodeLine({
  text,
  number,
  gutter,
  language,
  inComment = false,
  tone,
  marked,
}: {
  text: string
  number?: number
  gutter: number
  language: ReturnType<typeof languageOf>
  /** The line starts inside a block comment. */
  inComment?: boolean
  tone?: 'add' | 'del'
  /** The line this was opened at. */
  marked?: boolean
}) {
  const c = useColors()
  const shown = text.length > MAX_LINE ? `${text.slice(0, MAX_LINE)}…` : text
  const parts: ReactNode[] = pieces(shown, language, inComment).map((piece, i) =>
    piece.tone === 'plain' ? (
      piece.text
    ) : (
      <Text key={i} style={{ color: c[TONES[piece.tone]] }}>
        {piece.text}
      </Text>
    ),
  )
  return (
    <View
      style={[
        styles.line,
        tone && { backgroundColor: tone === 'add' ? c.successSoft : c.dangerSoft },
        marked && { backgroundColor: c.warningSoft },
      ]}
    >
      <Text style={[styles.number, { width: gutter, color: tone ? (tone === 'add' ? c.success : c.danger) : c.fgFaint }]}>{number}</Text>
      {tone && <Text style={[styles.sign, { color: tone === 'add' ? c.success : c.danger }]}>{tone === 'add' ? '+' : '−'}</Text>}
      <Text selectable style={[styles.text, { color: c.foreground }]}>
        {parts.length ? parts : ' '}
      </Text>
    </View>
  )
})

const styles = StyleSheet.create({
  line: { flexDirection: 'row', paddingLeft: 6, paddingRight: 12 },
  number: { fontFamily: monoFont, fontSize: 11, lineHeight: 19, textAlign: 'right', marginRight: 10 },
  sign: { width: 12, fontFamily: monoFont, fontSize: 12, lineHeight: 19 },
  text: { flex: 1, fontFamily: monoFont, fontSize: 12, lineHeight: 19 },
})
