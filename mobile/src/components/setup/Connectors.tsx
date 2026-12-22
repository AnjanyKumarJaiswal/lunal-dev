import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import { Section } from '@/components/Card'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import Limits, { limitsAge, planName } from '@/components/Limits'
import { LogoTile } from '@/components/Logo'
import { showActions } from '@/components/Sheet'
import { Text, TextInput } from '@/components/Text'
import { type ConnectorInfo, type Credential, type CredentialKind, type Sandbox, useDeleteCredential, useVerifyCredential } from '@/hooks/useProviders'
import { apiErrorCode, apiErrorMessage } from '@/lib/api'
import { confirmDestructive, haptics, notify } from '@/lib/feedback'
import { monoFont, noFocusRing, useColors } from '@/lib/theme'

const openForm = (kind: CredentialKind, provider: string, credential?: string) => router.push({ pathname: '/connect', params: { kind, provider, credential } })

/** Everything that can be connected: what is, each with its keys, then the rest. */
export default function Connectors({ kind, catalog, credentials, sandboxes }: { kind: CredentialKind; catalog: ConnectorInfo[]; credentials: Credential[]; sandboxes: Sandbox[] }) {
  const c = useColors()
  const [query, setQuery] = useState('')
  const keysOf = (id: string) => credentials.filter((key) => key.kind === kind && key.provider === id)
  const q = query.trim().toLowerCase()
  const found = catalog.filter((item) => [item.name, ...keysOf(item.id).map((key) => key.label)].some((text) => text.toLowerCase().includes(q)))
  const connected = found.filter((item) => keysOf(item.id).length)
  const rest = found.filter((item) => !keysOf(item.id).length)
  const what = kind === 'AGENT' ? 'agents' : 'providers'

  return (
    <>
      {catalog.length > 6 && (
        <View style={[styles.search, { backgroundColor: c.wash, borderColor: c.border }]}>
          <Icon ios="magnifyingglass" md="search" size={17} color={c.fgSubtle} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${what}`}
            placeholderTextColor={c.fgFaint}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
            accessibilityLabel={`Search ${what}`}
            style={[styles.input, { color: c.foreground }]}
          />
        </View>
      )}
      {!found.length && <Text style={[styles.none, { color: c.fgSubtle }]}>No {what} match.</Text>}
      {connected.length > 0 && (
        <Section title="Connected">
          {connected.map((item, i) => (
            <View key={item.id} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }}>
              <Head item={item}>
                <Button small variant="secondary" label="Add key" onPress={() => openForm(kind, item.id)} />
              </Head>
              {keysOf(item.id).map((key) => (
                <KeyRow key={key.id} credential={key} connector={item} running={sandboxes.filter((sandbox) => sandbox.credentialId === key.id).length} />
              ))}
            </View>
          ))}
        </Section>
      )}
      {rest.length > 0 && (
        <Section title={connected.length ? 'Not connected' : undefined}>
          {rest.map((item, i) => (
            <View key={item.id} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }}>
              <Head item={item}>
                <Button small variant="secondary" label="Connect" onPress={() => openForm(kind, item.id)} />
              </Head>
            </View>
          ))}
        </Section>
      )}
    </>
  )
}

function Head({ item, children }: { item: ConnectorInfo; children: React.ReactNode }) {
  const c = useColors()
  return (
    <View style={styles.head}>
      <LogoTile id={item.id} name={item.name} />
      <View style={styles.text}>
        <Text
          accessibilityRole="link"
          accessibilityHint="Opens its website"
          numberOfLines={1}
          onPress={() => void WebBrowser.openBrowserAsync(item.website)}
          style={[styles.name, { color: c.foreground }]}
        >
          {item.name}
        </Text>
        <Text numberOfLines={2} style={[styles.line, { color: c.fgSubtle }]}>
          {item.description}
        </Text>
      </View>
      {children}
    </View>
  )
}

/** A key: how it is, what its account has left, and what can be done with it. */
function KeyRow({ credential, connector, running }: { credential: Credential; connector: ConnectorInfo; running: number }) {
  const c = useColors()
  const verify = useVerifyCredential()
  const remove = useDeleteCredential()
  const valid = credential.status === 'VALID'
  const agent = credential.kind === 'AGENT'
  const limits = credential.limits

  const check = async () => {
    try {
      const result = await verify.mutateAsync(credential.id)
      if (result.status === 'VALID') return haptics.success()
      haptics.error()
      notify(`${connector.name} rejected this key`, 'Replace it with a new one.')
    } catch (error) {
      haptics.error()
      notify(`Couldn't check ${connector.name}`, apiErrorMessage(error))
    }
  }
  const destroy = async () => {
    const stops = running ? `This also stops ${running} running sandbox${running === 1 ? '' : 'es'} on ${connector.name}. ` : ''
    if (!(await confirmDestructive(`Remove “${credential.label}”?`, `${stops}Tasks using this ${connector.name} key won't start until you add another.`, 'Remove'))) return
    remove.mutate(
      { id: credential.id, destroySandboxes: running > 0 },
      {
        onError: (error) => {
          haptics.error()
          notify(apiErrorCode(error) === 'credential_in_use' ? 'Sandboxes are still running' : `Couldn't remove ${credential.label}`, apiErrorMessage(error))
        },
      },
    )
  }
  const options = () =>
    showActions(credential.label, [
      { label: agent ? 'Check key and usage' : 'Check key', icon: <Icon ios="arrow.clockwise" md="refresh" color={c.fgMuted} />, onPress: () => void check() },
      { label: 'Show key', icon: <Icon ios="eye" md="visibility" color={c.fgMuted} />, onPress: () => router.push({ pathname: '/reveal', params: { id: credential.id } }) },
      { label: 'Replace key', icon: <Icon ios="key" md="key" color={c.fgMuted} />, onPress: () => openForm(credential.kind, connector.id, credential.id) },
      { label: 'Remove', icon: <Icon ios="trash" md="delete" color={c.danger} />, destructive: true, separated: true, onPress: () => void destroy() },
    ])

  const facts = [running > 0 && `${running} running`, limits?.plan && `${planName(limits.plan)} plan`, limits && `usage ${limitsAge(limits)}`].filter(Boolean).join(' · ')
  return (
    <View style={[styles.key, { borderTopColor: c.border }]}>
      <View style={styles.keyTop}>
        <View style={[styles.dot, { backgroundColor: valid ? c.success : c.danger }]} />
        <View style={styles.text}>
          <Text numberOfLines={1} style={[styles.label, { color: c.foreground }]}>
            {credential.label}
            <Text style={[styles.hint, { color: c.fgSubtle }]}>  ••••{credential.hint}</Text>
          </Text>
          {!valid ? (
            <Text numberOfLines={3} style={[styles.line, { color: c.danger }]}>
              {credential.lastError || 'This key stopped working.'}
            </Text>
          ) : facts ? (
            <Text style={[styles.line, { color: c.fgSubtle }]}>{facts}</Text>
          ) : null}
        </View>
        {verify.isPending ? (
          <View style={styles.spinner}>
            <ActivityIndicator size="small" color={c.fgSubtle} />
          </View>
        ) : (
          <IconButton label={`${credential.label} options`} ios="ellipsis" md="more_horiz" onPress={options} />
        )}
      </View>
      {limits && (
        <View style={styles.limits}>
          <Limits limits={limits} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  search: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, marginBottom: -8 },
  input: { flex: 1, height: 44, fontSize: 16, ...noFocusRing },
  none: { fontSize: 14, textAlign: 'center', paddingVertical: 24 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '500' },
  line: { fontSize: 13, lineHeight: 18 },
  key: { marginLeft: 62, paddingRight: 8, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  keyTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 14.5, fontWeight: '500' },
  hint: { fontFamily: monoFont, fontSize: 12.5, fontWeight: '400' },
  spinner: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  limits: { paddingTop: 10, paddingBottom: 4, paddingLeft: 17, paddingRight: 8 },
})
