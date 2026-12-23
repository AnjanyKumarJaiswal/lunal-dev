import { router, Stack } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AboveKeyboard from '@/components/AboveKeyboard'
import { HeaderButton } from '@/components/AppHeader'
import Button from '@/components/Button'
import Icon from '@/components/Icon'
import { Text, TextInput } from '@/components/Text'
import { confirmDestructive } from '@/lib/feedback'
import { textRequest } from '@/lib/textScreen'
import { monoFont, noFocusRing, useColors } from '@/lib/theme'

/** Long text with the whole screen to itself. Nothing changes until it's done. */
export default function TextScreen() {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const [request] = useState(textRequest)
  const [text, setText] = useState(request?.value ?? '')
  if (!request) return null
  const changed = text !== request.value
  const close = async () => {
    if (changed && text.trim() && !(await confirmDestructive('Discard what you typed?', "It isn't saved yet.", 'Discard'))) return
    router.back()
  }
  return (
    <>
      <Stack.Screen
        options={{
          title: request.title,
          // A swipe down would lose what's typed.
          gestureEnabled: !changed,
          headerLeft: () => (
            <HeaderButton label="Close" onPress={() => void close()}>
              <Icon ios="xmark" md="close" size={17} color={c.foreground} />
            </HeaderButton>
          ),
        }}
      />
      <AboveKeyboard rest={Math.max(insets.bottom, 12)} gap={12}>
        <View style={[styles.screen, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {request.line ? <Text style={[styles.line, { color: c.fgMuted }]}>{request.line}</Text> : null}
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={request.placeholder}
            placeholderTextColor={c.fgFaint}
            multiline
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            smartInsertDelete={false}
            accessibilityLabel={request.title}
            style={[styles.box, request.mono && styles.mono, { color: c.foreground, backgroundColor: c.wash, borderColor: c.border }]}
          />
          <View style={styles.bottom}>
            <Text style={[styles.count, { color: c.fgSubtle }]}>{request.count?.(text)}</Text>
            <Button
              label={request.action ?? 'Done'}
              onPress={() => {
                request.onDone(text)
                router.back()
              }}
            />
          </View>
        </View>
      </AboveKeyboard>
    </>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  line: { fontSize: 13.5, lineHeight: 19 },
  box: {
    flex: 1,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
    ...noFocusRing,
  },
  mono: { fontFamily: monoFont, fontSize: 13.5, lineHeight: 20 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  count: { flex: 1, fontSize: 13, fontVariant: ['tabular-nums'] },
})
