import { useAuth } from '@clerk/expo'
import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Button from '@/components/Button'
import Loader from '@/components/Loader'
import { useGetMe } from '@/hooks/useMe'
import { setAuthNotice } from '@/lib/authNotice'
import { useColors } from '@/lib/theme'

/** Signed in with Clerk, and core knows the account: as web's ProtectedRoute. */
export default function AppLayout() {
  const { data: me, isLoading, isError, error, refetch, isRefetching } = useGetMe()
  const { signOut } = useAuth()
  const c = useColors()
  const rejected = !isLoading && !isError && me === null

  // Core refused a valid Clerk session (blocked or unverified account): end it,
  // so sign-in doesn't bounce straight back here.
  useEffect(() => {
    if (!rejected) return
    setAuthNotice("Your account can't access this app.")
    void signOut()
  }, [rejected, signOut])

  if (isLoading || rejected) return <Loader message="Signing you in…" />

  // Core unreachable or erroring: keep the session and let them retry.
  if (isError) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.title, { color: c.foreground }]}>Couldn't reach the server</Text>
        <Text style={[styles.body, { color: c.fgMuted }]}>{error.message || 'Check your connection, then try again.'}</Text>
        <View style={styles.actions}>
          <Button label="Try again" loading={isRefetching} onPress={() => void refetch()} />
          <Button label="Sign out" variant="ghost" onPress={() => void signOut()} />
        </View>
      </View>
    )
  }

  return <Stack screenOptions={{ headerShown: false }} />
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  actions: { marginTop: 12, alignSelf: 'stretch', gap: 8 },
})
