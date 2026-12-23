import type { RequestReply, UserRequest } from '@lunal/shared'
import { type ComponentProps, useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import Button from '@/components/Button'
import Icon from '@/components/Icon'
import { Text, TextInput } from '@/components/Text'
import { haptics } from '@/lib/feedback'
import { monoFont, noFocusRing, useColors } from '@/lib/theme'

const TITLE = { shell: 'Run this command?', edit: 'Make this change?', tool: 'Use this tool?', other: 'Allow this?' } as const
type Glyph = Pick<ComponentProps<typeof Icon>, 'ios' | 'md'>
const ICON: Record<keyof typeof TITLE, Glyph> = {
  shell: { ios: 'terminal', md: 'terminal' },
  edit: { ios: 'pencil', md: 'edit' },
  tool: { ios: 'wrench.and.screwdriver', md: 'build' },
  other: { ios: 'hand.raised', md: 'back_hand' },
}
const QUESTION: Glyph = { ios: 'questionmark.bubble', md: 'help' }

/** What the agent is waiting on, above the prompt box: a permission, a choice or a question. */
export default function RequestCard({
  request,
  more,
  folded,
  onUnfold,
  onReply,
}: {
  request: UserRequest
  /** How many more wait after it. */
  more: number
  /** One row, while a message is typed under it: with the keyboard up there's no room for both. */
  folded?: boolean
  onUnfold?: () => void
  onReply: (reply: RequestReply) => Promise<unknown>
}) {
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

  const permission = request.kind === 'permission' ? request : null
  /** The rest wait while one is on its way. */
  const button = (key: string) => ({ loading: sending === key, disabled: !!sending && sending !== key })

  const tile = (
    <View style={[styles.tile, { backgroundColor: c.warningSoft }]}>
      <Icon {...(permission ? ICON[permission.action] : QUESTION)} size={17} color={c.warning} />
    </View>
  )

  // Nothing to allow from here: it's answered with all of it in sight.
  if (folded) {
    const title = request.kind === 'permission' ? TITLE[request.action] : request.question
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`The agent is waiting: ${title}`}
        accessibilityHint="Hides the keyboard and shows all of it"
        onPress={onUnfold}
        style={({ pressed }) => [
          styles.card,
          styles.folded,
          { backgroundColor: c.surface, borderColor: c.border },
          pressed && { opacity: 0.8 },
        ]}
      >
        {tile}
        <View style={styles.titles}>
          <Text numberOfLines={1} style={[styles.title, { color: c.foreground }]}>
            {title}
          </Text>
          {permission ? (
            <Text numberOfLines={1} style={[styles.code, { color: c.fgMuted }]}>
              {permission.summary}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.review, { color: c.foreground, backgroundColor: c.washStrong }]}>{permission ? 'Review' : 'Answer'}</Text>
      </Pressable>
    )
  }

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      accessibilityRole="alert"
      style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
    >
      <View style={styles.head}>
        {tile}
        <View style={styles.titles}>
          <Text style={[styles.title, { color: c.foreground }]}>
            {request.kind === 'permission' ? TITLE[request.action] : request.question}
          </Text>
          {permission?.detail ? <Text style={[styles.detail, { color: c.fgMuted }]}>{permission.detail}</Text> : null}
        </View>
        {more > 0 && (
          <Text accessibilityLabel={`${more} more waiting`} style={[styles.more, { color: c.fgMuted, backgroundColor: c.wash }]}>
            +{more}
          </Text>
        )}
      </View>
      {request.kind === 'permission' ? (
        <>
          <ScrollView nestedScrollEnabled style={[styles.summary, { backgroundColor: c.wash }]} contentContainerStyle={styles.summaryInner}>
            <Text selectable style={[styles.code, { color: c.foreground }]}>
              {request.summary}
            </Text>
          </ScrollView>
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button
                variant="soft"
                label="Deny"
                {...button('deny')}
                onPress={() => send('deny', { kind: 'permission', decision: 'deny' })}
              />
            </View>
            <View style={styles.wide}>
              <Button
                variant="soft"
                label="Always allow"
                {...button('always')}
                onPress={() => send('always', { kind: 'permission', decision: 'allow-always' })}
              />
            </View>
            <View style={styles.action}>
              <Button label="Allow" {...button('allow')} onPress={() => send('allow', { kind: 'permission', decision: 'allow' })} />
            </View>
          </View>
        </>
      ) : request.kind === 'choice' ? (
        <>
          <ScrollView
            nestedScrollEnabled
            style={styles.options}
            contentContainerStyle={styles.optionsInner}
            keyboardShouldPersistTaps="handled"
          >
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
                  style={({ pressed }) => [
                    styles.option,
                    { backgroundColor: picked || pressed ? c.washStrong : c.wash, borderColor: picked ? c.borderFocus : 'transparent' },
                  ]}
                >
                  <View style={styles.optionText}>
                    <Text style={[styles.optionLabel, { color: c.foreground }]}>{option.label}</Text>
                    {option.hint ? <Text style={[styles.detail, { color: c.fgSubtle }]}>{option.hint}</Text> : null}
                  </View>
                  {request.multiple ? (
                    <Icon
                      ios={picked ? 'checkmark.circle.fill' : 'circle'}
                      md={picked ? 'check_circle' : 'radio_button_unchecked'}
                      size={19}
                      color={picked ? c.foreground : c.fgFaint}
                    />
                  ) : picked ? (
                    <Icon ios="checkmark" md="check" size={15} color={c.foreground} />
                  ) : (
                    <Icon ios="chevron.right" md="chevron_right" size={12} color={c.fgFaint} />
                  )}
                </Pressable>
              )
            })}
          </ScrollView>
          {request.multiple && (
            <Button
              label="Send"
              disabled={!chosen.length}
              loading={sending === 'many'}
              onPress={() => send('many', { kind: 'choice', chosen })}
            />
          )}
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
          <Button
            label="Send"
            disabled={!text.trim()}
            loading={sending === 'text'}
            onPress={() => send('text', { kind: 'text', text: text.trim() })}
          />
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The task box's corners, right above it.
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 12, gap: 12, marginBottom: 8 },
  folded: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  review: { fontSize: 14, fontWeight: '500', lineHeight: 34, paddingHorizontal: 12, borderRadius: 9, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tile: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, minHeight: 34, justifyContent: 'center', gap: 1 },
  title: { fontSize: 15.5, fontWeight: '600', lineHeight: 21, letterSpacing: -0.1 },
  summary: { maxHeight: 160, borderRadius: 10 },
  summaryInner: { paddingHorizontal: 12, paddingVertical: 10 },
  code: { fontFamily: monoFont, fontSize: 12.5, lineHeight: 18 },
  detail: { fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  wide: { flex: 1.45 },
  more: { fontSize: 12.5, fontWeight: '500', lineHeight: 22, paddingHorizontal: 8, borderRadius: 7, overflow: 'hidden', marginTop: 6 },
  options: { maxHeight: 280 },
  optionsInner: { gap: 6 },
  option: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  optionText: { flex: 1, gap: 1 },
  optionLabel: { fontSize: 15, lineHeight: 20 },
  answer: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, height: 44, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, ...noFocusRing },
})
