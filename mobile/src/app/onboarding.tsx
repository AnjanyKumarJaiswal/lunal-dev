import { Image } from 'expo-image'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { type ReactNode, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GitHubIcon, GoogleIcon, PlaceIcon } from '@/components/BrandIcons'
import Button from '@/components/Button'
import { Row, Section, Tile } from '@/components/Card'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import Loader from '@/components/Loader'
import { LogoTile } from '@/components/Logo'
import { Text } from '@/components/Text'
import { useEnvironments } from '@/hooks/useEnvironments'
import { useGithubStatus } from '@/hooks/useGithub'
import { useGithubConnect } from '@/hooks/useGithubConnect'
import { type MeUser, useGetMe, useSaveOnboarding } from '@/hooks/useMe'
import { dismissOnboarding, ONBOARDING_STEPS as STEPS, type OnboardingStep, useOnboardingSteps } from '@/hooks/useOnboarding'
import { type CredentialKind, useAgentCatalog, useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import { apiErrorMessage } from '@/lib/api'
import { haptics, notify } from '@/lib/feedback'
import { useColors } from '@/lib/theme'

const REPO = 'lunal-cloud/lunal'

const COPY: Record<OnboardingStep, { title: string; line: string }> = {
  heard: { title: 'Where did you hear about Lunal?', line: 'It helps us know what’s working.' },
  github: { title: 'Connect GitHub', line: 'Agents clone your repos and open pull requests. You choose which repos.' },
  agent: { title: 'Add a coding agent', line: 'Your own subscription or API key: Claude Code, Codex and more.' },
  sandbox: { title: 'Choose a sandbox provider', line: 'The machines your agents run in. They bill to your own account.' },
  environment: { title: 'Add an environment', line: 'The repos a task starts from, with their setup script and variables.' },
  star: { title: 'One last thing', line: 'If Lunal looks useful, a star on GitHub helps more people find it.' },
}

/** A new account's first steps, one at a time. It opens on the first that isn't done, and can be closed. */
export default function Onboarding() {
  const { data: me } = useGetMe()
  return me ? <Steps me={me} /> : <Loader />
}

function Steps({ me }: { me: MeUser }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const steps = useOnboardingSteps(me)
  const save = useSaveOnboarding()
  const [step, setStep] = useState<OnboardingStep | null>(null)
  const current = step ?? (steps.loading ? null : steps.next)
  const index = current ? STEPS.indexOf(current) : 0
  const saved = me.heardFrom ?? ''
  const [heard, setHeard] = useState(!saved || PLACES.some((place) => place.name === saved) ? saved : 'Other')

  const close = () => {
    dismissOnboarding(me.id)
    router.back()
  }
  const next = async () => {
    if (!current) return
    try {
      if (current === 'heard' && heard !== me.heardFrom) await save.mutateAsync({ heardFrom: heard })
      if (current === 'star') {
        await save.mutateAsync({ complete: true })
        haptics.success()
        return router.back()
      }
      setStep(STEPS[index + 1]!)
    } catch (error) {
      haptics.error()
      notify("Couldn't save that", apiErrorMessage(error))
    }
  }
  const ready = current === 'heard' ? !!heard : current ? steps.done[current] || current === 'star' : false

  return (
    <View style={[styles.screen, { backgroundColor: c.background, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={styles.top}>
        <View accessible accessibilityLabel={`Step ${index + 1} of ${STEPS.length}`} style={styles.dots}>
          {STEPS.map((id, i) => (
            <Animated.View
              key={id}
              layout={LinearTransition.duration(220)}
              style={[
                styles.dot,
                { width: i === index ? 18 : 6, backgroundColor: i === index ? c.foreground : i < index ? c.fgSubtle : c.washStrong },
              ]}
            />
          ))}
        </View>
        <IconButton label="Close" ios="xmark" md="close" size={17} onPress={close} />
      </View>
      {!current ? (
        <Loader />
      ) : (
        <Animated.View key={current} entering={FadeIn.duration(200)} style={styles.fill}>
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.titles}>
              <Text accessibilityRole="header" style={[styles.title, { color: c.foreground }]}>
                {COPY[current].title}
              </Text>
              <Text style={[styles.line, { color: c.fgMuted }]}>{COPY[current].line}</Text>
            </View>
            {current === 'heard' && <Heard value={heard} onChange={setHeard} />}
            {current === 'github' && <Github />}
            {current === 'agent' && <Connect kind="AGENT" />}
            {current === 'sandbox' && <Connect kind="SANDBOX" />}
            {current === 'environment' && <Environments />}
            {current === 'star' && <Star />}
          </ScrollView>
        </Animated.View>
      )}
      <View style={styles.actions}>
        {index > 0 && (
          <View style={styles.back}>
            <Button label="Back" variant="secondary" onPress={() => setStep(STEPS[index - 1]!)} />
          </View>
        )}
        <View style={styles.fill}>
          <Button
            label={current === 'star' ? 'Start using Lunal' : 'Continue'}
            disabled={!ready}
            loading={save.isPending}
            onPress={() => void next()}
          />
        </View>
      </View>
    </View>
  )
}

const PLACES: { name: string; icon: (color: string) => ReactNode }[] = [
  { name: 'X (Twitter)', icon: (color) => <PlaceIcon place="x" color={color} /> },
  { name: 'YouTube', icon: (color) => <PlaceIcon place="youtube" color={color} /> },
  { name: 'Reddit', icon: (color) => <PlaceIcon place="reddit" color={color} /> },
  { name: 'Hacker News', icon: (color) => <PlaceIcon place="hackernews" color={color} /> },
  { name: 'Google search', icon: () => <GoogleIcon /> },
  { name: 'An AI assistant', icon: (color) => <Icon ios="sparkles" md="auto_awesome" size={18} color={color} /> },
  { name: 'A friend or colleague', icon: (color) => <Icon ios="person.2" md="group" size={18} color={color} /> },
  { name: 'Other', icon: (color) => <Icon ios="ellipsis" md="more_horiz" size={18} color={color} /> },
]

function Heard({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const c = useColors()
  return (
    <View accessibilityRole="radiogroup" style={styles.places}>
      {PLACES.map(({ name, icon }) => {
        const on = name === value
        return (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (!on) haptics.select()
              onChange(name)
            }}
            style={({ pressed }) => [
              styles.place,
              { borderColor: on ? c.borderFocus : c.border, backgroundColor: on || pressed ? c.wash : c.surface },
            ]}
          >
            {icon(name.startsWith('X') ? c.foreground : c.fgMuted)}
            <Text style={[styles.placeName, { color: c.foreground }]}>{name}</Text>
            {on && <Icon ios="checkmark" md="check" size={15} color={c.foreground} />}
          </Pressable>
        )
      })}
    </View>
  )
}

function Github() {
  const c = useColors()
  const status = useGithubStatus()
  const github = useGithubConnect()
  const data = status.data
  if (!data) {
    if (!status.errorUpdateCount) return <Text style={[styles.line, { color: c.fgMuted }]}>Checking…</Text>
    return (
      <Section>
        <Row
          first
          title="Couldn't check GitHub"
          line={apiErrorMessage(status.error, 'Trying again…')}
          tile={
            <Tile>
              <GitHubIcon color={c.foreground} />
            </Tile>
          }
          right={<Button small variant="secondary" label="Try again" loading={status.isFetching} onPress={() => void status.refetch()} />}
        />
      </Section>
    )
  }
  if (!data.configured) {
    return (
      <Text style={[styles.notice, { color: c.warning, backgroundColor: c.warningSoft }]}>
        GitHub isn't set up on this server. You can carry on: agents just can't clone repos or open pull requests yet.
      </Text>
    )
  }
  const signedIn = data.connected && !data.needsReconnect
  const installations = data.connected ? data.installations : []
  const done = signedIn && installations.length > 0
  return (
    <Section>
      <Row
        first
        title={done && data.connected ? `Connected as @${data.account.login}` : signedIn ? 'Choose repos' : 'Your GitHub account'}
        line={
          done
            ? `Repos from ${installations.map((i) => i.account).join(', ')}`
            : signedIn
              ? 'Now pick the repos agents can use.'
              : 'So agents can work on your repos as you.'
        }
        tile={<Tile>{done ? <Icon ios="checkmark" md="check" size={16} color={c.success} /> : <GitHubIcon color={c.foreground} />}</Tile>}
        right={
          done ? (
            <Button
              small
              variant="secondary"
              label="Change"
              loading={github.busy}
              onPress={() => void (installations.length === 1 ? github.manage(installations[0]!.settingsUrl) : github.install())}
            />
          ) : (
            <Button small label={signedIn ? 'Choose' : 'Connect'} loading={github.busy} onPress={() => void github.connect()} />
          )
        }
      />
    </Section>
  )
}

/** The ones most people pick come first. */
const FEATURED: Record<CredentialKind, string[]> = { AGENT: ['claude-code', 'codex', 'opencode'], SANDBOX: ['modal', 'vercel', 'sprites'] }

function Connect({ kind }: { kind: CredentialKind }) {
  const c = useColors()
  const agents = useAgentCatalog()
  const providers = useProviderCatalog()
  const credentials = useCredentials()
  const catalog = (kind === 'AGENT' ? agents.data : providers.data) ?? []
  const connected = new Set(credentials.data?.flatMap((key) => (key.kind === kind && key.status === 'VALID' ? [key.provider] : [])))
  const rank = (id: string) => (connected.has(id) ? -1 : FEATURED[kind].includes(id) ? FEATURED[kind].indexOf(id) : 99)
  return (
    <Section>
      {[...catalog]
        .sort((a, b) => rank(a.id) - rank(b.id))
        .map((item, i) => (
          <Row
            key={item.id}
            first={i === 0}
            title={item.name}
            line={item.description}
            tile={<LogoTile id={item.id} name={item.name} />}
            right={connected.has(item.id) ? <Icon ios="checkmark.circle.fill" md="check_circle" size={18} color={c.success} /> : undefined}
            chevron={!connected.has(item.id)}
            onPress={() => router.push({ pathname: '/connect', params: { kind, provider: item.id } })}
          />
        ))}
    </Section>
  )
}

function Environments() {
  const c = useColors()
  const list = useEnvironments().data ?? []
  return (
    <Section>
      {list.map((environment, i) => (
        <Row
          key={environment.id}
          first={i === 0}
          title={environment.name}
          line={environment.repos.map((repo) => repo.fullName).join(', ')}
          tile={
            <Tile>
              <Icon ios="square.3.layers.3d" md="layers" size={17} color={c.fgMuted} />
            </Tile>
          }
          right={<Icon ios="checkmark.circle.fill" md="check_circle" size={18} color={c.success} />}
        />
      ))}
      <Row
        first={!list.length}
        title={list.length ? 'Add another environment' : 'New environment'}
        tile={
          <Tile>
            <Icon ios="plus" md="add" size={17} color={c.fgMuted} />
          </Tile>
        }
        onPress={() => router.push({ pathname: '/environment/[id]', params: { id: 'new' } })}
      />
    </Section>
  )
}

function Star() {
  const c = useColors()
  const [starred, setStarred] = useState(false)
  return (
    <View style={styles.star}>
      <Image source={require('@/assets/images/logo.webp')} style={styles.logo} />
      <Text style={[styles.repo, { color: c.foreground }]}>{REPO}</Text>
      <Text style={[styles.line, { color: c.fgMuted }]}>Run your coding agents in the cloud.</Text>
      <View style={styles.starButton}>
        <Button
          variant="secondary"
          label={starred ? 'Thanks for the star!' : 'Star on GitHub'}
          icon={<GitHubIcon size={17} color={c.foreground} />}
          onPress={() => {
            setStarred(true)
            void WebBrowser.openBrowserAsync(`https://github.com/${REPO}`)
          }}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 14 },
  fill: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 12, height: 44 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  body: { padding: 20, gap: 22 },
  titles: { gap: 6 },
  title: { fontSize: 24, fontWeight: '600', letterSpacing: -0.5 },
  line: { fontSize: 15, lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 10 },
  back: { width: 96 },
  places: { gap: 8 },
  place: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
  },
  placeName: { flex: 1, fontSize: 15 },
  notice: { fontSize: 14, lineHeight: 20, borderRadius: 10, overflow: 'hidden', padding: 12 },
  star: { alignItems: 'center', gap: 4, paddingTop: 24 },
  logo: { width: 80, height: 80, borderRadius: 18, marginBottom: 12 },
  repo: { fontSize: 16, fontWeight: '500' },
  starButton: { marginTop: 18, minWidth: 220 },
})
