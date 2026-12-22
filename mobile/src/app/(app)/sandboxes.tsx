import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import { Row, Section } from '@/components/Card'
import LoadFailed from '@/components/LoadFailed'
import { LogoTile } from '@/components/Logo'
import { SkeletonRows } from '@/components/Motion'
import Page from '@/components/Page'
import SaveBar, { SAVE_BAR } from '@/components/SaveBar'
import Segmented from '@/components/Segmented'
import Connectors from '@/components/setup/Connectors'
import {
  type Credential,
  type ListedSandbox,
  type ProviderInfo,
  type SandboxStatus,
  useActiveSandboxes,
  useCredentials,
  useDestroySandbox,
  useProviderCatalog,
  useSandboxSync,
} from '@/hooks/useProviders'
import { Text, TextInput } from '@/components/Text'
import { useRefresh } from '@/hooks/useRefresh'
import { type Settings, useSettings } from '@/hooks/useSettings'
import { apiErrorMessage } from '@/lib/api'
import { confirmDestructive, haptics, notify } from '@/lib/feedback'
import { type SettingsDraft, useSettingsDraft } from '@/lib/settingsDraft'
import { noFocusRing, useColors } from '@/lib/theme'
import { shortAge } from '@/lib/time'

/** Sandboxes: the machines tasks run in, who provides them, and when an idle one pauses. */
export default function Sandboxes() {
  const providers = useProviderCatalog()
  const credentials = useCredentials()
  const sandboxes = useActiveSandboxes()
  const sync = useSandboxSync()
  const settings = useSettings()
  const draft = useSettingsDraft(settings.data)
  const refresh = useRefresh(credentials.refetch, sync.refetch)
  const [tab, setTab] = useState<'providers' | 'running'>('providers')

  const failed = (!providers.data && providers.error) || (!credentials.data && credentials.error)
  if (failed) {
    return (
      <LoadFailed
        title="Couldn't load sandboxes"
        error={failed}
        retrying={providers.isFetching || credentials.isFetching}
        onRetry={() => void Promise.all([providers.refetch(), credentials.refetch()])}
      />
    )
  }
  const list = sandboxes.data ?? []
  return (
    <View style={{ flex: 1 }}>
      <Page refreshControl={refresh} bottom={draft.bar.open ? SAVE_BAR : 0}>
        <Segmented
          label="Sandboxes"
          value={tab}
          options={[
            { value: 'providers', label: 'Providers' },
            { value: 'running', label: list.length ? `Sandboxes · ${list.length}` : 'Sandboxes' },
          ]}
          onChange={setTab}
        />
        {!providers.data || !credentials.data ? (
          <SkeletonRows />
        ) : tab === 'providers' ? (
          <Connectors kind="SANDBOX" catalog={providers.data} credentials={credentials.data} sandboxes={list} />
        ) : (
          <>
            <Running sandboxes={list} credentials={credentials.data} providers={providers.data} checking={sync.isFetching} />
            {settings.data && draft.settings && <Idle settings={draft.settings} saved={settings.data} onChange={draft.change} />}
          </>
        )}
      </Page>
      <SaveBar {...draft.bar} />
    </View>
  )
}

const STATES: Record<SandboxStatus, { label: string; order: number }> = {
  STARTING: { label: 'Starting', order: 0 },
  RUNNING: { label: 'Running', order: 1 },
  STOPPED: { label: 'Paused', order: 2 },
  ERROR: { label: 'Failed', order: 3 },
  TERMINATED: { label: 'Ended', order: 4 },
}

function Running({ sandboxes, credentials, providers, checking }: { sandboxes: ListedSandbox[]; credentials: Credential[]; providers: ProviderInfo[]; checking: boolean }) {
  const c = useColors()
  const destroy = useDestroySandbox()
  const nameOf = (id: string) => providers.find((provider) => provider.id === id)?.name ?? id
  /** The key's label, where its provider has several. */
  const keyOf = (sandbox: ListedSandbox) => {
    const keys = credentials.filter((key) => key.provider === sandbox.provider)
    return keys.length > 1 ? keys.find((key) => key.id === sandbox.credentialId)?.label : undefined
  }
  const dot: Record<SandboxStatus, string> = { STARTING: c.info, RUNNING: c.success, STOPPED: c.fgFaint, ERROR: c.danger, TERMINATED: c.fgFaint }
  const terminate = async (sandbox: ListedSandbox) => {
    const stays = sandbox.task ? ' The task stays: your next message starts a new sandbox.' : ''
    if (!(await confirmDestructive('Terminate this sandbox?', `It's deleted from ${nameOf(sandbox.provider)}, with any changes that weren't pushed.${stays}`, 'Terminate'))) return
    destroy.mutate(sandbox.id, {
      onError: (error) => {
        haptics.error()
        notify("Couldn't terminate the sandbox", apiErrorMessage(error))
      },
    })
  }

  const sorted = [...sandboxes].sort((a, b) => STATES[a.status].order - STATES[b.status].order || b.lastActiveAt.localeCompare(a.lastActiveAt))
  return (
    <Section
      title="Your sandboxes"
      note="Ones you delete at the provider leave this list too."
      action={checking ? <ActivityIndicator size="small" color={c.fgSubtle} /> : undefined}
    >
      {!sorted.length && <Row first title="None right now" line="A task starts one with its first message." />}
      {sorted.map((sandbox, i) => {
        const age = shortAge(sandbox.lastActiveAt)
        const task = sandbox.task
        return (
          <Row
            key={sandbox.id}
            first={i === 0}
            title={task?.title ?? 'No task'}
            line={[STATES[sandbox.status].label, nameOf(sandbox.provider), keyOf(sandbox), age === 'now' ? 'used just now' : `used ${age} ago`].filter(Boolean).join(' · ')}
            tile={
              <View>
                <LogoTile id={sandbox.provider} name={nameOf(sandbox.provider)} />
                <View style={[styles.dot, { backgroundColor: dot[sandbox.status], borderColor: c.surface }]} />
              </View>
            }
            chevron={false}
            action={<Button small variant="danger" label="Terminate" onPress={() => void terminate(sandbox)} />}
            onPress={task ? () => router.navigate({ pathname: '/tasks/[id]', params: { id: task.id } }) : undefined}
          />
        )
      })}
    </Section>
  )
}

/** When an unused sandbox pauses, and when a paused one is deleted. */
function Idle({ settings, saved, onChange }: { settings: Settings; saved: Settings; onChange: (draft: SettingsDraft) => void }) {
  return (
    <Section title="When idle" note="Paused sandboxes stop billing for compute.">
      <Duration
        first
        title="Pause when idle"
        line={
          saved.snapshotsEnabled
            ? 'After this long with no agent, terminal or file activity. It resumes on its own when you use the task again, with your files where you left them. Where a provider can’t pause, your work is saved and the sandbox shut down instead.'
            : 'After this long with no agent, terminal or file activity. It resumes on its own when you send a message or open the terminal, with your files where you left them.'
        }
        unit="min"
        presets={[5, 10, 15, 30, 60]}
        value={settings.sandboxIdleMinutes}
        saved={saved.sandboxIdleMinutes}
        limits={saved.limits.sandboxIdleMinutes}
        onChange={(sandboxIdleMinutes) => onChange({ sandboxIdleMinutes })}
      />
      <Duration
        title="Delete when unused"
        line={
          saved.snapshotsEnabled
            ? 'After this many days without use. Your files, changes and the agent’s conversation are saved first, and using the task again brings them back in a fresh sandbox.'
            : 'After this many days without use. The task stays: your next message starts a fresh sandbox and clones the repo again. Changes that weren’t pushed are lost.'
        }
        unit="days"
        presets={[1, 3, 7, 14, 30]}
        value={settings.sandboxDeleteDays}
        saved={saved.sandboxDeleteDays}
        limits={saved.limits.sandboxDeleteDays}
        onChange={(sandboxDeleteDays) => onChange({ sandboxDeleteDays })}
      />
    </Section>
  )
}

function Duration({
  title,
  line,
  unit,
  presets,
  value,
  saved,
  limits,
  first,
  onChange,
}: {
  title: string
  line: string
  unit: 'min' | 'days'
  presets: number[]
  value: number
  saved: number
  limits: { min: number; max: number }
  first?: boolean
  onChange: (value: number) => void
}) {
  const c = useColors()
  /** While another value is typed. */
  const [typed, setTyped] = useState<string | null>(null)
  const number = Number(typed)
  const valid = typed === null || (Number.isInteger(number) && number >= limits.min && number <= limits.max)
  return (
    <View style={[styles.setting, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
      <Text style={[styles.title, { color: c.foreground }]}>{title}</Text>
      <Text style={[styles.line, { color: c.fgSubtle }]}>{line}</Text>
      <Segmented
        label={title}
        value={presets.includes(value) ? String(value) : ''}
        options={presets.map((preset) => ({ value: String(preset), label: `${preset}${unit === 'min' ? 'm' : 'd'}` }))}
        onChange={(next) => {
          setTyped(null)
          onChange(Number(next))
        }}
      />
      <View style={styles.other}>
        <Text style={[styles.line, { color: c.fgSubtle }]}>or</Text>
        <TextInput
          value={typed ?? String(value)}
          onChangeText={(text) => {
            setTyped(text)
            const next = Number(text)
            // Not one it can have (or not yet): as saved, so half a number is never sent.
            onChange(Number.isInteger(next) && next >= limits.min && next <= limits.max ? next : saved)
          }}
          onBlur={() => setTyped(null)}
          keyboardType="number-pad"
          selectTextOnFocus
          accessibilityLabel={`${title}, in ${unit}`}
          style={[styles.number, { color: c.foreground, backgroundColor: c.wash, borderColor: valid ? c.border : c.danger }]}
        />
        <Text style={[styles.line, { color: valid ? c.fgSubtle : c.danger }]}>{valid ? unit : `Pick ${limits.min} to ${limits.max} ${unit}`}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', right: -3, bottom: -3, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  setting: { gap: 10, padding: 16 },
  title: { fontSize: 15, fontWeight: '500' },
  line: { fontSize: 13, lineHeight: 18 },
  other: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  number: { width: 64, height: 36, borderRadius: 9, borderWidth: StyleSheet.hairlineWidth, textAlign: 'center', fontSize: 15, fontVariant: ['tabular-nums'], ...noFocusRing },
})
