import { useState } from 'react'
import AgentLogo from '@/components/agents/AgentLogo'
import ConnectProviderDialog from '@/components/providers/ConnectProviderDialog'
import SandboxLogo from '@/components/providers/SandboxLogo'
import Menu, { MenuItem } from '@/components/ui/Menu'
import { cx } from '@/components/ui/cx'
import { IconCheck, IconChevronDown } from '@/icons'
import type { ConnectorInfo, Credential, CredentialKind } from '@/hooks/useProviders'

/**
 * Onboarding's agent and sandbox steps: what's connected so far, then a
 * dropdown of every agent (or provider). Picking one opens its connect form
 * over the page.
 */
export default function ConnectorSelect({
  kind,
  catalog,
  credentials,
}: {
  kind: CredentialKind
  catalog: ConnectorInfo[]
  credentials: Credential[]
}) {
  const [connecting, setConnecting] = useState<ConnectorInfo | null>(null)
  const connected = credentials.filter((c) => c.kind === kind && c.status === 'VALID')
  const connectedIds = new Set(connected.map((c) => c.provider))
  const names = new Map(catalog.map((item) => [item.id, item.name]))
  const logo = (id: string, className = 'size-4') =>
    kind === 'AGENT' ? <AgentLogo agent={id} className={className} /> : <SandboxLogo provider={id} className={className} />
  const noun = kind === 'AGENT' ? 'agent' : 'sandbox provider'

  return (
    <div className="flex flex-col gap-3">
      {connected.length > 0 && (
        <ul className="rounded-xl bg-surface shadow-card">
          {connected.map((credential) => (
            <li key={credential.id} className="flex items-center gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-wash">{logo(credential.provider)}</span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">
                {names.get(credential.provider) ?? credential.provider}
                {credential.label !== names.get(credential.provider) && (
                  <span className="ml-2 font-normal text-fg-subtle">{credential.label}</span>
                )}
              </span>
              <span className="flex items-center gap-1 text-[12.5px] text-success">
                <IconCheck className="size-3.5" /> Connected
              </span>
            </li>
          ))}
        </ul>
      )}

      <Menu
        align="start"
        className="w-full"
        // As wide as the box it opens from; long lists scroll.
        width="w-[min(33rem,calc(100vw-3rem))] max-h-80 overflow-y-auto"
        trigger={(props) => (
          <button
            type="button"
            {...props}
            className={cx(
              'flex h-10 w-full items-center gap-2.5 rounded-[9px] bg-surface px-3.5 text-left text-[13.5px] shadow-card transition-shadow hover:shadow-card-hover',
              props['aria-expanded'] && 'shadow-card-hover',
            )}
          >
            <span className="min-w-0 flex-1 truncate text-fg-muted">
              {connected.length ? `Add another ${noun}` : `Choose ${kind === 'AGENT' ? 'an' : 'a'} ${noun}`}
            </span>
            <IconChevronDown
              className={cx('size-4 shrink-0 text-fg-subtle transition-transform duration-200', props['aria-expanded'] && 'rotate-180')}
            />
          </button>
        )}
      >
        {catalog.map((item) => (
          <MenuItem
            key={item.id}
            icon={logo(item.id)}
            hint={connectedIds.has(item.id) ? 'Connected' : undefined}
            onSelect={() => setConnecting(item)}
          >
            {item.name}
          </MenuItem>
        ))}
      </Menu>

      <ConnectProviderDialog provider={connecting} kind={kind} onClose={() => setConnecting(null)} />
    </div>
  )
}
