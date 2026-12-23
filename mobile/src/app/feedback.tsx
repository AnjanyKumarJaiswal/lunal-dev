import { useMutation } from '@tanstack/react-query'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet } from 'react-native'
import { HeaderButton } from '@/components/AppHeader'
import Button from '@/components/Button'
import Icon from '@/components/Icon'
import Page from '@/components/Page'
import { Text } from '@/components/Text'
import TextField from '@/components/TextField'
import { api, apiErrorMessage } from '@/lib/api'
import { haptics } from '@/lib/feedback'
import { useColors } from '@/lib/theme'

const COPY = {
  FEEDBACK: { title: 'Send feedback', line: 'What’s working, what isn’t, what you’d like to see.', placeholder: 'Your thoughts…' },
  BUG: {
    title: 'Report a bug',
    line: 'What happened, and what you expected instead. Steps to repeat it help most.',
    placeholder: 'What went wrong…',
  },
}

/** Feedback or a bug report, to the people who make Lunal. */
export default function Feedback() {
  const params = useLocalSearchParams<{ kind?: string }>()
  const kind = params.kind === 'BUG' ? 'BUG' : 'FEEDBACK'
  const copy = COPY[kind]
  const c = useColors()
  const [message, setMessage] = useState('')
  const send = useMutation({ mutationFn: () => api.post('/feedback', { kind, message: message.trim(), page: '/mobile' }) })
  return (
    <>
      <Stack.Screen
        options={{
          title: copy.title,
          headerLeft: () => (
            <HeaderButton label="Close" onPress={() => router.back()}>
              <Icon ios="xmark" md="close" size={17} color={c.foreground} />
            </HeaderButton>
          ),
        }}
      />
      <Page style={{ gap: 16 }}>
        <Text style={[styles.line, { color: c.fgMuted }]}>{copy.line}</Text>
        <TextField
          label="Message"
          value={message}
          onChangeText={setMessage}
          placeholder={copy.placeholder}
          multiline
          autoFocus
          autoCapitalize="sentences"
          autoCorrect
          maxLength={5000}
          style={styles.box}
          error={send.isError ? apiErrorMessage(send.error) : null}
        />
        <Button
          label="Send"
          loading={send.isPending}
          disabled={!message.trim()}
          onPress={() =>
            send.mutate(undefined, {
              onSuccess: () => {
                haptics.success()
                router.back()
              },
              onError: () => haptics.error(),
            })
          }
        />
      </Page>
    </>
  )
}

const styles = StyleSheet.create({ line: { fontSize: 14, lineHeight: 20 }, box: { minHeight: 150, maxHeight: 300 } })
