import { useAuth } from '@clerk/expo'
import { Image } from 'expo-image'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Button from '@/components/Button'
import { useGetMe } from '@/hooks/useMe'
import { useColors } from '@/lib/theme'

export default function Home() {
  const { data: me } = useGetMe()
  const { signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const insets = useSafeAreaInsets()
  const c = useColors()
  if (!me) return null

  const name = [me.firstName, me.lastName].filter(Boolean).join(' ')
  const initial = (name || me.email).charAt(0).toUpperCase()

  return (
    <View style={[styles.screen, { backgroundColor: c.background, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.profile}>
        {me.imageUrl ? (
          <Image source={me.imageUrl} style={styles.avatar} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[styles.avatar, styles.initial, { backgroundColor: c.washStrong }]}>
            <Text style={[styles.initialText, { color: c.foreground }]}>{initial}</Text>
          </View>
        )}
        {name ? <Text style={[styles.name, { color: c.foreground }]}>{name}</Text> : null}
        <Text style={[styles.email, { color: c.fgMuted }]}>{me.email}</Text>
      </View>
      <Button
        label="Sign out"
        variant="secondary"
        loading={signingOut}
        onPress={() => {
          setSigningOut(true)
          void signOut().finally(() => setSigningOut(false))
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between' },
  profile: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  avatar: { width: 72, height: 72, borderRadius: 36, marginBottom: 8 },
  initial: { alignItems: 'center', justifyContent: 'center' },
  initialText: { fontSize: 28, fontWeight: '600' },
  name: { fontSize: 20, fontWeight: '600' },
  email: { fontSize: 14 },
})
