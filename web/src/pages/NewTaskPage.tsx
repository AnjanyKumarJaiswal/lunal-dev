import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { IconAdd, IconArrowRight, IconCube, IconLock, IconPlug } from '@/icons'
import AgentMenu from '@/components/tasks/AgentMenu'
import ConnectProviderDialog from '@/components/providers/ConnectProviderDialog'
import SandboxLogo from '@/components/providers/SandboxLogo'
import ChipSelect from '@/components/tasks/ChipSelect'
import NestedMenu from '@/components/tasks/NestedMenu'
import Composer from '@/components/tasks/Composer'
import { EmptyState } from '@/components/ui/Card'
import { buttonClass } from '@/components/ui/classes'
import { useEnvironments } from '@/hooks/useEnvironments'
import { useBackgroundImage, useSettings } from '@/hooks/useSettings'
import { useGithubStatus } from '@/hooks/useGithub'
import {
  useAgentCatalog,
  withKeyModels,
  effortChoices,
  useCredentialSizes,
  useCredentials,
  useProviderCatalog,
  type Machine,
  type ProviderInfo,
} from '@/hooks/useProviders'
import { useCreateTask } from '@/hooks/useTasks'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import PlanDialog from '@/components/billing/PlanDialog'
import { useBilling } from '@/hooks/useBilling'
import { toast } from '@/lib/toast'
import AccessChip from '@/components/tasks/AccessChip'
import DotField from '@/components/ui/DotField'
import { cx } from '@/components/ui/cx'
import { DOT_COLORS, setBackground, useBackground } from '@/lib/background'
import { useAccessMode } from '@/lib/accessMode'
import { useHarnesses } from '@/hooks/useHarnesses'

export default function NewTaskPage() {
  const navigate = useNavigate()
  const github = useGithubStatus()
  const githubReady = github.data?.configured === true && github.data.connected && !github.data.needsReconnect
  const environments = useEnvironments()
  const credentials = useCredentials()
  const providers = useProviderCatalog()
  const agents = useAgentCatalog()
  const create = useCreateTask()
  const [access, setAccess] = useAccessMode()
  const background = useBackground()
  const { harnesses } = useHarnesses()
  const settings = useSettings()
  const picture = useBackgroundImage(background.style === 'image' ? settings.data?.backgroundImage : null)
  const defaults = settings.data?.defaults
  const [params, setParams] = useSearchParams()
  // Back from Polar's checkout: wait for the payment to land.
  const [checkedOut] = useState(() => params.get('checkout') === 'success')
  const billing = useBilling(checkedOut)
  const needsPlan = billing.data?.enabled === true && !billing.data.licensed
  const [planOpen, setPlanOpen] = useState(false)
  useEffect(() => {
    if (!checkedOut) return
    setParams({}, { replace: true })
  }, [checkedOut, setParams])
  useEffect(() => {
    if (checkedOut && billing.data?.licensed) toast.success('You’re on the Self-host plan', { description: 'Start your first task.' })
  }, [checkedOut, billing.data?.licensed])

  const [prompt, setPrompt] = useState('')
  const [environmentId, setEnvironmentId] = useState('')
  const [sandboxKey, setSandboxKey] = useState('')
  // A sandbox provider picked from the menu that has no key yet: its connect dialog.
  const [connectingProvider, setConnectingProvider] = useState<ProviderInfo | null>(null)
  const [agentKey, setAgentKey] = useState('')
  // Empty until picked: the saved defaults apply.
  const [model, setModel] = useState('')
  const [effort, setEffort] = useState('')
  const [size, setSize] = useState('')

  const sandboxKeys = (credentials.data ?? []).filter((c) => c.kind === 'SANDBOX' && c.status === 'VALID')
  const agentKeys = (credentials.data ?? []).filter((c) => c.kind === 'AGENT' && c.status === 'VALID')
  const names = new Map([...(providers.data ?? []), ...(agents.data ?? [])].map((c) => [c.id, c.name]))

  const environment = environments.data?.find((e) => e.id === environmentId) ?? environments.data?.[0]
  const chosenSandboxKey = sandboxKey || sandboxKeys[0]?.id || ''
  const chosenAgentKey =
    agentKey || agentKeys.find((k) => k.id === defaults?.agentCredentialId)?.id || agentKeys[0]?.id || ''
  const chosenKey = agentKeys.find((k) => k.id === chosenAgentKey)
  const agent = withKeyModels(agents.data?.find((a) => a.id === chosenKey?.provider), chosenKey)
  const chosenModel = model || defaults?.model || ''
  const chosenEffort = effort || defaults?.effort || ''
  const provider = providers.data?.find((p) => p.id === sandboxKeys.find((k) => k.id === chosenSandboxKey)?.provider)
  // This key's sizes (locked past its account's limits), or the provider's until they load.
  const keySizes = useCredentialSizes(chosenSandboxKey)
  const { sizes, fixedSize } = keySizes.data ?? provider ?? { sizes: [] }
  const pickable = sizes.filter((s) => !s.unavailable)
  // The pick if it's available here, else 2 CPU, else the biggest that is.
  const chosenSize =
    pickable.find((s) => s.id === size)?.id ?? pickable.find((s) => s.id === 'small')?.id ?? pickable.at(-1)?.id ?? ''
  const shownMachine = sizes.find((s) => s.id === chosenSize) ?? fixedSize
  const sizeLabel = shownMachine && machineLabel(shownMachine)

  const loading = github.isLoading || credentials.isLoading || environments.isLoading
  const missing = [
    !githubReady && 'connect GitHub',
    sandboxKeys.length === 0 && 'add a sandbox provider',
    agentKeys.length === 0 && 'add a coding agent',
  ].filter(Boolean) as string[]

  const submit = async () => {
    if (!environment) return
    if (needsPlan) return setPlanOpen(true)
    try {
      const task = await create.mutateAsync({
        environmentId: environment.id,
        prompt: prompt.trim(),
        sandboxCredentialId: chosenSandboxKey,
        agentCredentialId: chosenAgentKey,
        // Sent as picked, so a task keeps what it started with.
        model: (agent?.models.some((m) => m.id === chosenModel) ? chosenModel : agent?.models[0]?.id) || undefined,
        effort: (() => {
          const { efforts, defaultEffort } = effortChoices(agent, chosenModel)
          return (efforts.includes(chosenEffort) ? chosenEffort : defaultEffort) || undefined
        })(),
        size: chosenSize || undefined,
        access,
      })
      navigate(`/tasks/${task.id}`)
    } catch (error) {
      if (apiErrorCode(error) === 'license_required') return setPlanOpen(true)
      toast.error("Couldn't start the task", { description: apiErrorMessage(error) })
    }
  }

  const newEnvironment = { label: 'New environment…', icon: <IconAdd />, onSelect: () => navigate('/environments/new') }

  return (
    // Nothing here is text to copy: a double-click on the background selects nothing (the box's own text still can).
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-12 select-none">
      {/* Pinned to the app's main panel (the nearest positioned box), so it fills it whatever the page's height. */}
      {background.style === 'image' && picture.data && (
        <img src={picture.data} alt="" className="pointer-events-none absolute inset-0 z-0 size-full object-cover select-none" />
      )}
      {background.style === 'dots' && (
        <>
          <DotField color={background.color} className="absolute inset-0 z-0 size-full opacity-70 dark:opacity-50" />
          <DotColorPicker color={background.color} />
        </>
      )}
      <ConnectProviderDialog provider={connectingProvider} kind="SANDBOX" onClose={() => setConnectingProvider(null)} />
      <PlanDialog open={planOpen} onClose={() => setPlanOpen(false)} />
      <div className="relative z-10 w-full max-w-2xl">
        <h1 className="sr-only">New task</h1>
        {/* No loader: the box shows at once and its menus fill in as the data arrives. The setup
            cards below replace it only once the data says something is missing. */}
        {!loading && missing.length > 0 ? (
          <Card>
            <EmptyState
              className="rounded-2xl bg-surface py-10 shadow-card"
              icon={<IconPlug />}
              title="Almost ready"
              description={`Before your first task, ${missing.join(', ')}.`}
            >
              <Link to="/setup" className={buttonClass({ variant: 'primary', size: 'sm' })}>
                Finish setup <IconArrowRight />
              </Link>
            </EmptyState>
          </Card>
        ) : !loading && !environment ? (
          <Card>
            <EmptyState
              className="rounded-2xl bg-surface py-10 shadow-card"
              icon={<IconCube />}
              title="Set up an environment"
              description="Pick a repo and, if it needs one, a setup script. Tasks start from it with everything installed."
            >
              <Link to="/environments/new" className={buttonClass({ variant: 'primary', size: 'sm' })}>
                <IconAdd /> New environment
              </Link>
            </EmptyState>
          </Card>
        ) : (
          <Composer
            value={prompt}
            onChange={setPrompt}
            onSubmit={submit}
            pending={create.isPending}
            autoFocus
            minRows={3}
            placeholder="Describe a change, a bug to fix, or a question about the code…"
            commands={chosenKey?.commands?.length ? chosenKey.commands : agent?.commands}
            footer={
              <>
                <NestedMenu
                  title="Sandbox and machine size"
                  summary={
                    <>
                      <span className="truncate">{provider?.name ?? 'Sandbox'}</span>
                      {sizeLabel && <span className="text-fg-subtle">{sizeLabel}</span>}
                    </>
                  }
                  rows={[
                    {
                      key: 'sandbox',
                      label: 'Sandbox',
                      value: provider?.name,
                      valueIcon: provider && <SandboxLogo provider={provider.id} className="size-3.5" />,
                      width: 'w-64',
                      // Like the agent menu: your keys, then every other provider to connect.
                      choices: [
                        ...sandboxKeys.map((k, index) => ({
                          id: k.id,
                          label: names.get(k.provider) ?? k.provider,
                          section: index === 0 ? 'Connected' : undefined,
                          icon: <SandboxLogo provider={k.provider} />,
                          hint: sandboxKeys.length > 1 ? k.label : undefined,
                        })),
                        ...(providers.data ?? [])
                          .filter((p) => !sandboxKeys.some((k) => k.provider === p.id))
                          .map((p, index) => ({
                            id: `none:${p.id}`,
                            label: p.name,
                            section: index === 0 ? 'Connect a provider' : undefined,
                            icon: <SandboxLogo provider={p.id} className="opacity-60" />,
                            hint: <span className="text-[11.5px] text-fg-faint">Add key</span>,
                          })),
                      ],
                      selected: chosenSandboxKey,
                      onPick: (id: string) => {
                        if (!id.startsWith('none:')) return setSandboxKey(id)
                        const info = providers.data?.find((p) => `none:${p.id}` === id)
                        if (info) setConnectingProvider(info)
                      },
                    },
                    ...(sizes.length || fixedSize
                      ? [
                          {
                            key: 'size',
                            label: 'Size',
                            value: sizeLabel,
                            width: sizes.length ? 'w-80' : 'w-[26rem]',
                            hintWhenSelected: true,
                            choices: sizes.length
                              ? sizes.map((s) => ({
                                  id: s.id,
                                  label: machineLabel(s),
                                  disabled: !!s.unavailable,
                                  hint: <SizeHint price={s.pricePerHour} locked={s.unavailable} />,
                                }))
                              : // The provider's template fixes the size: that one machine, then every other size, locked.
                                [
                                  { id: 'fixed', label: machineLabel(fixedSize!), hint: <SizeHint price={fixedSize!.pricePerHour} /> },
                                  ...ALL_SIZES.filter((s) => s.cpus !== fixedSize!.cpus || s.memoryGB !== fixedSize!.memoryGB).map((s) => ({
                                    id: `locked:${s.cpus}-${s.memoryGB}`,
                                    label: machineLabel(s),
                                    disabled: true,
                                    hint: <SizeHint price={0} locked={`${provider?.name ?? 'It'}: needs a template at this size`} />,
                                  })),
                                ],
                            selected: sizes.length ? chosenSize : 'fixed',
                            onPick: (id: string) => sizes.length && setSize(id),
                          },
                        ]
                      : []),
                  ]}
                />
                <AgentMenu
                  agent={agent}
                  harnesses={harnesses}
                  harness={chosenAgentKey}
                  onHarnessChange={setAgentKey}
                  model={chosenModel}
                  onModelChange={setModel}
                  effort={chosenEffort}
                  onEffortChange={setEffort}
                />
              </>
            }
            tray={
              <>
                <ChipSelect
                  label="Environment"
                  icon={<IconCube />}
                  value={environment?.id ?? ''}
                  placeholder="Environment"
                  onChange={setEnvironmentId}
                  searchable={(environments.data?.length ?? 0) > 6}
                  menuWidth="w-80"
                  options={(environments.data ?? []).map((e) => {
                    const repos = e.repos.map((repo) => repo.fullName).join(', ')
                    return { value: e.id, label: e.name, hint: e.name === repos ? undefined : repos }
                  })}
                  action={newEnvironment}
                />
                <div className="ml-auto">
                  <AccessChip value={access} onChange={setAccess} />
                </div>
              </>
            }
          />
        )}
      </div>
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[16px] bg-tray p-1">{children}</div>
}

const machineLabel = (machine: Pick<Machine, 'cpus' | 'memoryGB'>) => `${machine.cpus} CPU / ${machine.memoryGB} GB`

/** Every machine size, as the providers that can pick one offer them (4 GB per CPU). */
const ALL_SIZES = [
  { cpus: 1, memoryGB: 4 },
  { cpus: 2, memoryGB: 8 },
  { cpus: 4, memoryGB: 16 },
  { cpus: 8, memoryGB: 32 },
  { cpus: 16, memoryGB: 64 },
]

/** A size's price per hour, and a lock with the reason when it can't be picked. */
function SizeHint({ price, locked }: { price: number; locked?: string }) {
  return (
    <span className="flex items-center gap-2">
      {/* No price when the provider doesn't list one per CPU and memory. */}
      {price > 0 && <span className="tabular-nums">${price.toFixed(2)}/hr</span>}
      {locked && (
        <span className="flex items-center gap-1 rounded-full border border-border px-1.5 py-px text-[11px] text-fg-muted">
          <IconLock className="size-3" />
          {locked}
        </span>
      )}
    </span>
  )
}

/** Bottom right of the page: the dots' color; hover it for the choices. */
function DotColorPicker({ color }: { color: string }) {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const custom = !DOT_COLORS.some((preset) => same(preset.value, color))
  // Each choice is a dot inside a round hit area; the chosen one gets a ring inside that area, so nothing spills out.
  const choice = (chosen: boolean) =>
    cx(
      'relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-full transition-colors',
      chosen ? 'ring-1 ring-foreground/50 ring-inset' : 'hover:bg-surface-hover',
    )
  const dot = 'size-3.5 rounded-full'
  return (
    <div className="group absolute right-4 bottom-4 z-20 flex items-center rounded-full border border-border bg-surface/90 p-1 shadow-card backdrop-blur">
      <div
        role="radiogroup"
        aria-label="Dot color"
        className="flex max-w-0 items-center overflow-hidden opacity-0 transition-[max-width,opacity] duration-200 ease-soft group-focus-within:max-w-72 group-focus-within:opacity-100 group-hover:max-w-72 group-hover:opacity-100 motion-reduce:transition-none"
      >
        <div className="flex items-center gap-0.5 pr-1">
          {DOT_COLORS.map((preset) => {
            const chosen = same(preset.value, color)
            return (
              <button
                key={preset.value}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={preset.label}
                title={preset.label}
                onClick={() => setBackground({ color: preset.value })}
                className={choice(chosen)}
              >
                <span className={dot} style={{ backgroundColor: preset.value }} />
              </button>
            )
          })}
          <label title="Any color" className={choice(custom)}>
            <span className={cx(dot, 'bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]')} />
            <span className="sr-only">Any color</span>
            <input
              type="color"
              value={color}
              onChange={(event) => setBackground({ color: event.target.value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        </div>
      </div>
      <button
        type="button"
        aria-label="Dot color"
        title="Dot color"
        className="grid size-6 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-hover"
      >
        <span className="size-4 rounded-full" style={{ backgroundColor: color }} />
      </button>
    </div>
  )
}
