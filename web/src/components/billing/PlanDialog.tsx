import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconCheck, IconCrown } from '@/icons'
import Dialog from '@/components/ui/Dialog'
import { cx } from '@/components/ui/cx'
import Spinner from '@/components/ui/Spinner'
import { formatPrice, useBilling, useCheckout } from '@/hooks/useBilling'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

/** What the Self-host plan gives. */
export const SELF_HOST_PERKS = [
  'Unlimited tasks',
  'Connect any coding agent',
  'Connect any sandbox provider',
  'Terminal, previews, computer use, etc.',
  'Work saved and restored',
  'Early access to new features',
  'Free lifetime updates',
  'Pay once',
  'Priority support',
]

function Perk({ children, featured = false }: { children: ReactNode; featured?: boolean }) {
  return (
    <li className="flex items-start gap-2 text-[13px] leading-5 text-foreground/80">
      <IconCheck className={cx('mt-0.5 size-4 shrink-0', featured ? 'text-brand' : 'text-foreground')} />
      {children}
    </li>
  )
}

function PlanCard({
  name,
  badge,
  featured = false,
  price,
  description,
  children,
  action,
  className,
}: {
  name: string
  badge?: ReactNode
  featured?: boolean
  price: ReactNode
  description: ReactNode
  children: ReactNode
  action: ReactNode
  className?: string
}) {
  return (
    <div
      className={cx(
        'flex flex-col rounded-xl p-5',
        featured
          ? 'bg-brand/5 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--brand)_40%,transparent)]'
          : 'bg-wash shadow-[inset_0_0_0_var(--hairline)_var(--border)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.01em]">
          {featured && <IconCrown className="size-4 text-brand" />}
          {name}
        </h3>
        {badge}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">{price}</div>
      <p className="mt-2 text-[13px] leading-5 text-fg-muted">{description}</p>
      <ul className="mt-5 mb-6 space-y-2.5">{children}</ul>
      <div className="mt-auto">{action}</div>
    </div>
  )
}

/** The Self-host plan's card: its price (and the crossed-out one), what it gives, and checkout. */
export function SelfHostPlan({ className }: { className?: string }) {
  const billing = useBilling()
  const checkout = useCheckout()
  const current = billing.data?.price ?? null
  const original = current && (billing.data?.originalPrice ?? 0) > current.amount ? billing.data!.originalPrice : 0
  const off = original ? Math.round((1 - current!.amount / original) * 100) : 0
  const licensed = billing.data?.licensed === true
  const buy = () =>
    checkout.mutate(undefined, {
      onError: (error) => toast.error("Couldn't open checkout", { description: apiErrorMessage(error) }),
    })
  const busy = checkout.isPending || checkout.isSuccess

  return (
    <PlanCard
      featured
      name="Self-host"
      className={className}
      badge={
        <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[12px] font-medium text-brand">
          {licensed ? 'Current' : 'One-time'}
        </span>
      }
      price={
        <>
          {original > 0 && (
            <span className="text-[15px] text-fg-subtle line-through">
              {formatPrice({ amount: original, currency: current!.currency })}
            </span>
          )}
          <span className="text-[26px] font-semibold tracking-[-0.02em]">{formatPrice(current) ?? '—'}</span>
          <span className="text-[13px] text-fg-subtle">once</span>
          {off > 0 && (
            <span className="ml-1 self-center rounded-full bg-success-soft px-2 py-0.5 text-[12px] font-semibold text-success">
              {off}% off
            </span>
          )}
        </>
      }
      description={
        licensed ? (
          'You have it for good.'
        ) : (
          <>
            Get it at the <span className="font-medium text-brand">launch price</span>, before it goes up. Pay once, yours for good.
          </>
        )
      }
      action={
        <button
          type="button"
          onClick={buy}
          disabled={busy || licensed}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-[13.5px] font-semibold text-on-brand transition-[filter,opacity] hover:brightness-105 disabled:opacity-60"
        >
          {busy ? <Spinner className="size-4" /> : <IconCrown className="size-4" />}
          {licensed ? 'You have Self-host' : busy ? 'Opening checkout…' : 'Get Self-host'}
        </button>
      }
    >
      {SELF_HOST_PERKS.map((perk) => (
        <Perk key={perk} featured>
          {perk}
        </Perk>
      ))}
    </PlanCard>
  )
}

/** The Self-host plan: offered when starting a task without it, and from the sidebar. */
export default function PlanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="sm"
      title="Get the Self-host plan"
      description="Everything is set up for free. Starting tasks needs the plan."
    >
      <SelfHostPlan />
      <p className="mt-3 text-center text-[13px] text-fg-muted">
        Student?{' '}
        <Link to="/settings/plan#student" onClick={onClose} className="font-medium text-foreground underline-offset-2 hover:underline">
          Get it free for a year
        </Link>
      </p>
    </Dialog>
  )
}
