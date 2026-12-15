import { cx } from '../ui/cx'

/** "Beta" beside the Lunal name while the app is in beta. Same pill as the sign-in page's "Last used". */
export default function BetaTag({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex h-[18px] shrink-0 items-center rounded-full bg-wash-strong px-1.5 text-[11px] leading-none font-medium tracking-normal text-fg-muted',
        className,
      )}
    >
      Beta
    </span>
  )
}
