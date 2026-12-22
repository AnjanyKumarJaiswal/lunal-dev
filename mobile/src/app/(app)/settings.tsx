import { useAuth } from '@clerk/expo'
import Constants from 'expo-constants'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useState } from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import { Row, Section } from '@/components/Card'
import Page from '@/components/Page'
import { Text } from '@/components/Text'
import { useBilling } from '@/hooks/useBilling'
import { useGithubStatus } from '@/hooks/useGithub'
import { useGetMe } from '@/hooks/useMe'
import { ACCESS_OPTIONS, useAccessMode } from '@/lib/prefs'
import { PickRow } from '@/components/PickField'
import { useColors } from '@/lib/theme'

const SUPPORT_EMAIL = 'therinkit@gmail.com'
const SUPPORT_X = 'https://x.com/damngruz'
const SUPPORT_DISCORD = 'https://discord.gg/3jJSy3HWX9'
const REPO = 'https://github.com/lunal-cloud/lunal'

/** Settings: web's account menu and settings, a card per group, Sign out at the end. */
export default function Settings() {
  const c = useColors()
  const { data: me } = useGetMe()
  const { signOut } = useAuth()
  const github = useGithubStatus().data
  const billing = useBilling().data
  const [access, setAccess] = useAccessMode()
  const [signingOut, setSigningOut] = useState(false)
  if (!me) return null
  const name = [me.firstName, me.lastName].filter(Boolean).join(' ')
  const githubValue = !github ? undefined : !github.configured ? 'Not set up' : !github.connected ? 'Connect' : github.needsReconnect ? 'Reconnect' : `@${github.account.login}`

  return (
    <Page>
      <View style={styles.profile}>
        {me.imageUrl ? (
          <Image source={me.imageUrl} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.initial, { backgroundColor: c.washStrong }]}>
            <Text style={[styles.initialText, { color: c.foreground }]}>{(name || me.email).charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.profileText}>
          {name ? <Text style={[styles.name, { color: c.foreground }]}>{name}</Text> : null}
          <Text numberOfLines={1} style={[styles.email, { color: c.fgMuted }]}>
            {me.email}
          </Text>
        </View>
      </View>

      {!me.onboardedAt && (
        <Section>
          <Row first title="Finish setting up" line="GitHub, an agent, a sandbox provider and an environment." onPress={() => router.push('/onboarding')} />
        </Section>
      )}

      <Section title="Tasks">
        <Row first title="New tasks" line="The agent, model and machine a task starts with, and branch names." onPress={() => router.push('/defaults')} />
        <PickRow
          label="Access"
          line="What the agent may do without asking."
          value={access}
          options={ACCESS_OPTIONS.map((option) => ({ id: option.value, label: option.label, detail: option.hint }))}
          onChange={(id) => setAccess(ACCESS_OPTIONS.find((option) => option.value === id)!.value)}
        />
      </Section>

      <Section title="Connected">
        <Row first title="GitHub" value={githubValue} onPress={() => router.push('/github')} />
        <Row title="Agents" onPress={() => router.push('/settings/agents')} />
        <Row title="Sandboxes" onPress={() => router.push('/settings/sandboxes')} />
        <Row title="Environments" onPress={() => router.push('/settings/environments')} />
      </Section>

      <Section title="App">
        <Row first title="Appearance" value="System" line="Light or dark follows your phone." />
        {billing ? <Row title="Plan" value={!billing.enabled ? 'Free on this server' : billing.licensed ? 'Self-host' : 'None yet'} /> : null}
      </Section>

      <Section title="Support">
        <Row first title="Send feedback" onPress={() => router.push({ pathname: '/feedback', params: { kind: 'FEEDBACK' } })} />
        <Row title="Report a bug" onPress={() => router.push({ pathname: '/feedback', params: { kind: 'BUG' } })} />
        <Row title="Email" line={SUPPORT_EMAIL} onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
        <Row title="X" line="@damngruz" onPress={() => void Linking.openURL(SUPPORT_X)} />
        <Row title="Discord" line="Join the community" onPress={() => void Linking.openURL(SUPPORT_DISCORD)} />
      </Section>

      <Section title="About">
        <Row first title="Lunal on GitHub" line="lunal-cloud/lunal" onPress={() => void WebBrowser.openBrowserAsync(REPO)} />
        <Row title="Version" value={Constants.expoConfig?.version ?? '–'} />
      </Section>

      <Button
        label="Sign out"
        variant="danger"
        loading={signingOut}
        onPress={() => {
          setSigningOut(true)
          void signOut().finally(() => setSigningOut(false))
        }}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 4, paddingTop: 4 },
  avatar: { width: 56, height: 56, borderRadius: 13 },
  initial: { alignItems: 'center', justifyContent: 'center' },
  initialText: { fontSize: 22, fontWeight: '600' },
  profileText: { flex: 1, gap: 2 },
  name: { fontSize: 20, fontWeight: '600', letterSpacing: -0.3 },
  email: { fontSize: 14 },
})
