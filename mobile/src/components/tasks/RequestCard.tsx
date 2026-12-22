import type { RequestReply, UserRequest } from '@lunal/shared'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import Icon from '@/components/Icon'
import { Text, TextInput } from '@/components/Text'
import { haptics } from '@/lib/feedback'
import { monoFont, noFocusRing, useColors } from '@/lib/theme'

const TITLE = { shell: 'Run this command?', edit: 'Make this change?', tool: 'Use this tool?', other: 'Allow this?' } as const

/** What the agent is waiting on, above the prompt box: a permission, a choice or a question. */
export default function RequestCard({ request, more, onReply }: { request: UserRequest; /** How many more wait after it. */ more: number; onReply: (reply: RequestReply) => Promise<unknown> }) {
  const c = useColors()
  const [sending, setSending] = useState<string | null>(null)
  const [chosen, setChosen] = useState<string[]>([])
  const [text, setText] = useState('')
  // The agent has stopped for you: worth a tap on the hand.
  useEffect(() => void haptics.press(), [])

  const send = (key: string, reply: RequestReply) => {
    if (sending) return
    setSending(key)
    haptics.select()
    // Gone once the request closes; if it couldn't be sent, it can be tried again.
    onReply(reply).catch(() => setSending(null))
  }

  return (
    <View accessibilityRole="alert" style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderStrong }]}>
      <Text style={[styles.title, { color: c.foreground }]}>{request.kind === 'permission' ? TITLE[request.action] : request.question}</Text>
      {request.kind === 'permission' ? (
        <>
          <ScrollView nestedScrollEnabled style={[styles.summary, { backgroundColor: c.wash }]} contentContainerStyle={styles.summaryInner}>
            <Text selectable style={[styles.code, { color: c.foreground }]}>
              {request.summary}
            </Text>
          </ScrollView>
          {request.detail ? <Text style={[styles.detail, { color: c.fgSubtle }]}>{request.detail}</Text> : null}
          <View style={styles.actions}>
            <Text style={[styles.more, { color: c.fgFaint }]}>{more > 0 ? `${more} more` : ''}</Text>
            <Button small variant="ghost" label="Deny" loading={sending === 'deny'} onPress={() => send('deny', { kind: 'permission', decision: 'deny' })} />
            <Button small variant="secondary" label="Always allow" loading={sending === 'always'} onPress={() => send('always', { kind: 'permission', decision: 'allow-always' })} />
            <Button small label="Allow" loading={sending === 'allow'} onPress={() => send('allow', { kind: 'permission', decision: 'allow' })} />
          </View>
        </>
      ) : request.kind === 'choice' ? (
        <>
          <ScrollView nestedScrollEnabled style={styles.options} keyboardShouldPersistTaps="handled">
            {request.options.map((option) => {
              const picked = chosen.includes(option.id) || sending === option.id
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole={request.multiple ? 'checkbox' : 'button'}
                  accessibilityState={{ checked: picked, disabled: !!sending }}
                  disabled={!!sending}
                  onPress={() =>
                    request.multiple
                      ? setChosen((list) => (list.includes(option.id) ? list.filter((id) => id !== option.id) : [...list, option.id]))
                      : send(option.id, { kind: 'choice', chosen: [option.id] })
                  }
                  style={({ pressed }) => [styles.option, { backgroundColor: picked ? c.infoSoft : pressed ? c.washStrong : 'transparent' }]}
                >
                  <View style={styles.optionText}>
                    <Text style={[styles.optionLabel, { color: c.foreground }]}>{option.label}</Text>
                    {option.hint ? <Text style={[styles.detail, { color: c.fgSubtle }]}>{option.hint}</Text> : null}
                  </View>
                  {picked ? <Icon ios="checkmark" md="check" size={15} color={c.info} /> : request.multiple ? null : <Icon ios="chevron.right" md="chevron_right" size={12} color={c.fgFaint} />}
                </Pressable>
              )
            })}
          </ScrollView>
          {request.multiple && <Button small label="Send" disabled={!chosen.length} loading={sending === 'many'} onPress={() => send('many', { kind: 'choice', chosen })} />}
        </>
      ) : (
        <View style={styles.answer}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Your answer"
            placeholderTextColor={c.fgFaint}
            returnKeyType="send"
            accessibilityLabel="Your answer"
            onSubmitEditing={() => text.trim() && send('text', { kind: 'text', text: text.trim() })}
            style={[styles.input, { color: c.foreground, backgroundColor: c.wash }]}
          />
          <Button label="Send" disabled={!text.trim()} loading={sending === 'text'} onPress={() => send('text', { kind: 'text', text: text.trim() })} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10, marginBottom: 8 },
  title: { fontSize: 15, fontWeight: '500', lineHeight: 21 },
  summary: { maxHeight: 150, borderRadius: 9 },
  summaryInner: { paddingHorizontal: 12, paddingVertical: 9 },
  code: { fontFamily: monoFont, fontSize: 12.5, lineHeight: 18 },
  detail: { fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  more: { flex: 1, fontSize: 12.5 },
  options: { maxHeight: 260, marginHorizontal: -6 },
  option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  optionText: { flex: 1, gap: 1 },
  optionLabel: { fontSize: 15, lineHeight: 20 },
  answer: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, ...noFocusRing },
})
