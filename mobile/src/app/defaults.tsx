import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { Row, Section } from '@/components/Card'
import LoadFailed from '@/components/LoadFailed'
import Logo from '@/components/Logo'
import { SkeletonRows } from '@/components/Motion'
import Page from '@/components/Page'
import { PickRow } from '@/components/PickField'
import SaveBar, { SAVE_BAR } from '@/components/SaveBar'
import { effortLabel } from '@/components/tasks/useAgentMenu'
import { Text } from '@/components/Text'
import TextField from '@/components/TextField'
import {
  machineLabel,
  resolveModel,
  useAgentCatalog,
  useCredentials,
  useCredentialSizes,
  useProviderCatalog,
  withKeyModels,
} from '@/hooks/useProviders'
import { type Settings, useSettings } from '@/hooks/useSettings'
import { type SettingsDraft, useSettingsDraft } from '@/lib/settingsDraft'
import { monoFont, useColors } from '@/lib/theme'

/** What a new task starts with, and how its branch is named. */
export default function Defaults() {
  const settings = useSettings()
  const draft = useSettingsDraft(settings.data)
  if (!settings.data && settings.isError) {
    return (
      <LoadFailed
        title="Couldn't load settings"
        error={settings.error}
        retrying={settings.isFetching}
        onRetry={() => void settings.refetch()}
      />
    )
  }
  return (
    <View style={{ flex: 1 }}>
      <Page bottom={draft.bar.open ? SAVE_BAR : 0}>
        {settings.data && draft.settings ? (
          <>
            <TaskDefaults settings={draft.settings} saved={settings.data} onChange={draft.change} />
            <Branches prefix={draft.settings.branchPrefix} onChange={(branchPrefix) => draft.change({ branchPrefix })} />
          </>
        ) : (
          <SkeletonRows />
        )}
      </Page>
      <SaveBar {...draft.bar} />
    </View>
  )
}

function TaskDefaults({ settings, saved, onChange }: { settings: Settings; saved: Settings; onChange: (draft: SettingsDraft) => void }) {
  const credentials = useCredentials().data ?? []
  const agents = useAgentCatalog().data ?? []
  const providers = useProviderCatalog().data ?? []
  const now = settings.defaults
  const was = saved.defaults
  const change = (defaults: SettingsDraft['defaults']) => onChange({ defaults })

  const keys = credentials.filter((key) => key.kind === 'AGENT' && key.status === 'VALID')
  const key = keys.find((k) => k.id === now.agentCredentialId) ?? keys[0]
  const wasKey = keys.find((k) => k.id === was.agentCredentialId) ?? keys[0]
  // With the models listed for that key, as in the task box.
  const agent = withKeyModels(
    agents.find((a) => a.id === key?.provider),
    key,
  )
  const model = resolveModel(agent, now.model ?? '')
  const effort = agent?.efforts.includes(now.effort ?? '') ? now.effort! : (agent?.defaultEffort ?? '')

  const sandboxKeys = credentials.filter((k) => k.kind === 'SANDBOX' && k.status === 'VALID')
  const sandboxKey = sandboxKeys.find((k) => k.id === now.sandboxCredentialId) ?? sandboxKeys[0]
  const wasSandboxKey = sandboxKeys.find((k) => k.id === was.sandboxCredentialId) ?? sandboxKeys[0]
  // Those past its account's limits left out.
  const sizes = (useCredentialSizes(sandboxKey?.id ?? '').data?.sizes ?? []).filter((size) => !size.unavailable)
  const sizeOf = (id: string | null) => sizes.find((size) => size.id === id)?.id ?? sizes[0]?.id ?? ''

  // Picking what a menu already showed for something unset is no change: what's saved goes back.
  const sameKey = key?.id === wasKey?.id
  const sameSandbox = sandboxKey?.id === wasSandboxKey?.id
  const wasEffort = agent?.efforts.includes(was.effort ?? '') ? was.effort : agent?.defaultEffort

  return (
    <>
      <Section title="Agent">
        {!key || !agent ? (
          <Row first title="Connect an agent" line="To pick the model tasks start with." onPress={() => router.push('/settings/agents')} />
        ) : (
          <>
            <PickRow
              first
              label="Coding agent"
              value={key.id}
              options={keys.map((k) => ({
                id: k.id,
                label: agents.find((a) => a.id === k.provider)?.name ?? k.provider,
                hint: k.label,
                icon: <Logo id={k.provider} size={17} />,
              }))}
              onChange={(id) =>
                change(
                  id === wasKey?.id
                    ? { agentCredentialId: was.agentCredentialId, model: was.model, effort: was.effort }
                    : { agentCredentialId: id, model: null, effort: null },
                )
              }
            />
            {agent.models.length > 0 && (
              <PickRow
                label="Model"
                value={model}
                options={agent.models.map((m) => ({ id: m.id, label: m.label, detail: m.description }))}
                onChange={(id) => change({ model: sameKey && id === resolveModel(agent, was.model ?? '') ? was.model : id })}
              />
            )}
            {agent.efforts.length > 0 && (
              <PickRow
                label="Effort"
                value={effort}
                options={agent.efforts.map((level) => ({ id: level, label: effortLabel(level) }))}
                onChange={(id) => change({ effort: sameKey && id === wasEffort ? was.effort : id })}
              />
            )}
          </>
        )}
      </Section>
      <Section title="Sandbox" footer="For one task, change any of these in the task box.">
        {!sandboxKey ? (
          <Row
            first
            title="Connect a sandbox provider"
            line="To pick the machine tasks start on."
            onPress={() => router.push('/settings/sandboxes')}
          />
        ) : (
          <>
            <PickRow
              first
              label="Provider"
              value={sandboxKey.id}
              options={sandboxKeys.map((k) => ({
                id: k.id,
                label: providers.find((p) => p.id === k.provider)?.name ?? k.provider,
                hint: k.label,
                icon: <Logo id={k.provider} size={17} />,
              }))}
              onChange={(id) =>
                change(
                  id === wasSandboxKey?.id
                    ? { sandboxCredentialId: was.sandboxCredentialId, size: was.size }
                    : { sandboxCredentialId: id, size: null },
                )
              }
            />
            {sizes.length > 0 && (
              <PickRow
                label="Machine size"
                value={sizeOf(now.size)}
                options={sizes.map((size) => ({ id: size.id, label: machineLabel(size) }))}
                onChange={(id) => change({ size: sameSandbox && id === sizeOf(was.size) ? was.size : id })}
              />
            )}
          </>
        )}
      </Section>
    </>
  )
}

/** A prefix, then words from the task's first message. */
function Branches({ prefix, onChange }: { prefix: string; onChange: (prefix: string) => void }) {
  const c = useColors()
  const trimmed = prefix.trim()
  const shown = trimmed && !/[/_-]$/.test(trimmed) ? `${trimmed}/` : trimmed
  return (
    <Section title="Branches" note="For environments that use their own branch per task.">
      <View style={styles.branch}>
        <TextField label="Branch prefix" mono value={prefix} maxLength={40} placeholder="No prefix" onChangeText={onChange} />
        <Text style={[styles.line, { color: c.fgSubtle }]}>
          As in <Text style={{ fontFamily: monoFont, color: c.foreground }}>{shown}add-search-a1b2c3</Text>
        </Text>
      </View>
    </Section>
  )
}

const styles = StyleSheet.create({
  branch: { gap: 8, padding: 16 },
  line: { fontSize: 13, lineHeight: 18 },
})
