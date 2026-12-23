import { router } from 'expo-router'
import type { AccessMode, AgentLimits } from '@lunal/shared'
import Logo from '@/components/Logo'
import { usePicker, type Choice, type PickerPage } from '@/components/Picker'
import type { Harness } from '@/hooks/useHarnesses'
import { effortChoices, type AgentInfo } from '@/hooks/useProviders'
import { ACCESS_OPTIONS } from '@/lib/prefs'
import { type Colors, useColors } from '@/lib/theme'

/** low → Low, xhigh → Extra high. */
export const effortLabel = (effort: string) => (effort === 'xhigh' ? 'Extra high' : effort.charAt(0).toUpperCase() + effort.slice(1))

/** Opens the form that connects a key for an agent or a sandbox provider. */
export const openConnect = (kind: 'AGENT' | 'SANDBOX', provider: string) =>
  router.push({ pathname: '/connect', params: { kind, provider } })

/** The tightest of a key's limits: "5-hour 92%". Nothing while there's plenty left. */
const limitHint = (limits: AgentLimits | null | undefined, c: Colors): Pick<Choice, 'hint' | 'hintColor'> => {
  const tightest = limits && [...limits.windows].sort((a, b) => b.usedPercent - a.usedPercent)[0]
  if (!tightest || (tightest.usedPercent < 50 && !limits.blocked)) return {}
  const used = Math.round(tightest.usedPercent)
  return { hint: `${tightest.label} ${used}%`, hintColor: limits.blocked || used >= 95 ? c.danger : used >= 80 ? c.warning : undefined }
}

/** Your connected keys, then what can still be connected, faded. The same list for harnesses and sandboxes. */
export const connectChoices = (
  connected: { id: string; mark: string; label: string; hint?: string; hintColor?: string }[],
  others: { id: string; label: string }[],
  heading: string,
): Choice[] => [
  ...connected.map((key, i) => ({
    id: key.id,
    label: key.label,
    hint: key.hint,
    hintColor: key.hintColor,
    icon: <Logo id={key.mark} />,
    section: i === 0 ? 'Connected' : undefined,
  })),
  ...others.map((other, i) => ({
    id: `none:${other.id}`,
    label: other.label,
    hint: 'Add key',
    icon: <Logo id={other.id} faded />,
    section: i === 0 ? heading : undefined,
  })),
]

/** What runs the task, as web's agent menu: the harness (agent key), its model and its effort. */
export function useAgentMenu({
  agent,
  harnesses,
  harness,
  onHarnessChange,
  harnessLocked,
  model,
  effort,
  onSelect,
  modelsListed = true,
  modelsDiscovering = false,
}: {
  agent: AgentInfo | undefined
  /** Left out where the harness is fixed (a chat that has started). */
  harnesses?: Harness[]
  harness?: string
  onHarnessChange?: (id: string) => void
  harnessLocked?: boolean
  model: string
  effort: string
  onSelect: (selection: { model?: string; effort?: string }) => void
  modelsListed?: boolean
  modelsDiscovering?: boolean
}) {
  const c = useColors()
  const models = agent?.models ?? []
  const currentModel = models.find((m) => m.id === model) ?? models[0]
  const { efforts, defaultEffort } = effortChoices(agent, currentModel?.id ?? '')
  const currentEffort = efforts.includes(effort) ? effort : defaultEffort
  const currentHarness = harnesses?.find((h) => h.id === harness) ?? harnesses?.[0]
  const mark = currentHarness?.agent ?? agent?.id

  const pages: PickerPage[] = []
  if (harnesses) {
    pages.push({
      key: 'harness',
      label: 'Harness',
      value: currentHarness?.label ?? agent?.name,
      icon: <Logo id={mark} size={16} />,
      disabled: harnessLocked,
      selected: currentHarness?.disabled ? undefined : currentHarness?.id,
      choices: connectChoices(
        harnesses.filter((h) => !h.disabled).map((h) => ({ id: h.id, mark: h.agent, label: h.label, ...limitHint(h.limits, c) })),
        harnesses.filter((h) => h.disabled).map((h) => ({ id: h.agent, label: h.label })),
        'Connect an agent',
      ),
      onPick: (id) => {
        if (id.startsWith('none:')) return () => openConnect('AGENT', id.slice(5))
        onHarnessChange?.(id)
      },
    })
  }
  pages.push({
    key: 'model',
    label: 'Model',
    value: currentModel?.label,
    selected: currentModel?.id,
    choices: models.map((m) => ({ id: m.id, label: m.label, detail: m.description })),
    note: modelsListed ? undefined : modelsDiscovering ? 'Finding this account’s models…' : 'Models available after its first task',
    onPick: (id) => onSelect({ model: id }),
    next: 'effort',
  })
  if (efforts.length) {
    pages.push({
      key: 'effort',
      label: 'Effort',
      value: currentEffort && effortLabel(currentEffort),
      selected: currentEffort,
      choices: efforts.map((level) => ({ id: level, label: effortLabel(level), hint: level === defaultEffort ? 'default' : undefined })),
      onPick: (id) => onSelect({ effort: id }),
    })
  }
  const open = usePicker({ title: 'Agent, model and effort', pages })
  return { open, mark, label: currentModel?.label ?? agent?.name ?? 'Agent', efforts }
}

/** What the agent may do without asking. */
export function useAccessMenu(access: AccessMode, onChange: (access: AccessMode) => void) {
  const open = usePicker({
    title: 'Access',
    pages: [
      {
        key: 'access',
        label: 'Access',
        selected: access,
        choices: ACCESS_OPTIONS.map((option) => ({ id: option.value, label: option.label, hint: option.hint })),
        onPick: (id) => onChange(id as AccessMode),
      },
    ],
  })
  return { open, label: ACCESS_OPTIONS.find((option) => option.value === access)!.label }
}
