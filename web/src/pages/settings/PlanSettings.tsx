import { SelfHostPlan, SELF_HOST_PERKS } from '@/components/billing/PlanDialog'
import { cardClass, rowsClass, SettingRow, SettingsFrame, SettingsSection } from '@/components/settings/SettingsFrame'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { Loading } from '@/components/ui/Spinner'
import { IconCheck } from '@/icons'
import { formatPrice, useBilling, usePortal } from '@/hooks/useBilling'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

/** The user's plan: Self-host, bought once through Polar. */
export default function PlanSettings() {
  const billing = useBilling()
  const portal = usePortal()
  const data = billing.data

  return (
    <SettingsFrame title="Plan" description="Lunal runs on your own agent subscriptions and sandbox keys.">
      {billing.isLoading || !data ? (
        <Loading />
      ) : !data.enabled ? (
        <SettingsSection>
          <div className={rowsClass}>
            <SettingRow title="Self-host" description="Payments aren't set up on this server, so everything is free.">
              <Badge tone="success">Active</Badge>
            </SettingRow>
          </div>
        </SettingsSection>
      ) : data.licensed ? (
        <SettingsSection>
          <div className={rowsClass}>
            <SettingRow
              title="Self-host"
              description={
                data.licensedAt
                  ? `Yours since ${new Date(data.licensedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}. Paid once.`
                  : 'Paid once.'
              }
            >
              <Badge tone="success">Active</Badge>
            </SettingRow>
            <div className="py-4">
              <ul className="space-y-2">
                {SELF_HOST_PERKS.map((perk) => (
                  <li key={perk} className="flex gap-2 text-[13px] leading-5 text-fg-muted">
                    <IconCheck className="mt-0.5 size-4 shrink-0 text-success" />
                    {perk}
                  </li>
                ))}
              </ul>
            </div>
            <SettingRow title="Receipts" description="Your order and invoice, on Polar.">
              <Button
                size="sm"
                loading={portal.isPending}
                onClick={() =>
                  portal.mutate(undefined, {
                    onError: (error) => toast.error("Couldn't open receipts", { description: apiErrorMessage(error) }),
                  })
                }
              >
                Open
              </Button>
            </SettingRow>
          </div>
        </SettingsSection>
      ) : (
        <SettingsSection
          title="No plan yet"
          description={`Add keys and set everything up for free. Starting tasks needs the Self-host plan${
            formatPrice(data.price) ? `, ${formatPrice(data.price)} once` : ''
          }.`}
        >
          <SelfHostPlan className={`${cardClass} p-5`} />
        </SettingsSection>
      )}
    </SettingsFrame>
  )
}
