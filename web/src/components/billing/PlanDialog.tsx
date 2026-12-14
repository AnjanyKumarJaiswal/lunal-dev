import { IconCheck } from '@/icons'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import { formatPrice, useBilling, useCheckout } from '@/hooks/useBilling'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

/** What the Self-host plan gives, shown wherever it's offered. */
export const SELF_HOST_PERKS = [
  'Unlimited tasks on your own agent subscriptions and keys',
  'Any sandbox provider you connect, billed to your account',
  'Your work saved and restored when sandboxes shut down',
  'Pay once, no subscription',
]

/** The plan, its price, and a checkout button. */
export function SelfHostPlan({ className }: { className?: string }) {
  const billing = useBilling()
  const checkout = useCheckout()
  const price = formatPrice(billing.data?.price ?? null)
  const current = billing.data?.price
  const original = current && billing.data!.originalPrice > current.amount ? billing.data!.originalPrice : 0
  const was = original ? formatPrice({ amount: original, currency: current!.currency }) : null
  const off = original ? Math.round((1 - current!.amount / original) * 100) : 0
  const buy = () =>
    checkout.mutate(undefined, {
      onError: (error) => toast.error("Couldn't open checkout", { description: apiErrorMessage(error) }),
    })
  return (
    <div className={className}>
      <div className="flex items-baseline gap-2">
        <span className="text-sm font-medium tracking-[-0.01em]">Self-host</span>
        {off > 0 && <Badge tone="success">{off}% off</Badge>}
        {price && (
          <span className="ml-auto text-[13px] text-fg-muted">
            {was && <span className="mr-1.5 text-fg-subtle line-through">{was}</span>}
            <span className="text-[20px] font-semibold tracking-[-0.02em] text-foreground">{price}</span> once
          </span>
        )}
      </div>
      <ul className="mt-3 space-y-2">
        {SELF_HOST_PERKS.map((perk) => (
          <li key={perk} className="flex gap-2 text-[13px] leading-5 text-fg-muted">
            <IconCheck className="mt-0.5 size-4 shrink-0 text-success" />
            {perk}
          </li>
        ))}
      </ul>
      <Button variant="primary" size="md" className="mt-5 w-full" onClick={buy} loading={checkout.isPending || checkout.isSuccess}>
        Get Self-host
      </Button>
    </div>
  )
}

/** Offered when starting a task without the plan. */
export default function PlanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} width="sm" title="Get the Self-host plan" description="Starting tasks needs a plan. Your keys and setup stay as they are.">
      <SelfHostPlan />
    </Dialog>
  )
}
