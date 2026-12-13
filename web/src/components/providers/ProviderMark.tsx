import AgentLogo, { hasAgentLogo } from '@/components/agents/AgentLogo'
import SandboxLogo, { hasSandboxLogo } from '@/components/providers/SandboxLogo'
import { cx } from '@/components/ui/cx'

/** A provider's mark on a small raised tile: the agent's or sandbox provider's logo when there is one, else its initial. */
export default function ProviderMark({ id, name, className }: { id?: string; name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        'flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-surface text-[13px] font-semibold text-foreground shadow-control',
        className,
      )}
    >
      {id && hasAgentLogo(id) ? (
        <AgentLogo agent={id} className="size-[18px]" />
      ) : id && hasSandboxLogo(id) ? (
        <SandboxLogo provider={id} className="size-[18px]" />
      ) : (
        name[0]
      )}
    </span>
  )
}
