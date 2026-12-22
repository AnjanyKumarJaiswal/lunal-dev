import { useHarnesses } from '@/hooks/useHarnesses'

/** How worrying the connected agents' usage limits are: a dot on the gauge. */
export const useUsageAlert = () => {
  const { harnesses } = useHarnesses()
  const connected = harnesses.filter((h) => !h.disabled)
  const worst = Math.max(0, ...connected.flatMap((h) => h.limits?.windows.map((w) => w.usedPercent) ?? []))
  const blocked = connected.some((h) => h.limits?.blocked)
  return { any: connected.length > 0, alert: blocked || worst >= 95 ? ('danger' as const) : worst >= 80 ? ('warning' as const) : null }
}
