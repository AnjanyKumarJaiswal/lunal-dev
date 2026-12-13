import { cx } from './cx'

/** A faint full ring with a quarter arc in the current color. */
export default function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('size-4 shrink-0 animate-spin [animation-duration:750ms]', className)}
    >
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
      <path d="M8 1.75A6.25 6.25 0 0 1 14.25 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** Centered spinner for a loading region. */
export function Loading({ className }: { className?: string }) {
  return (
    <div className={cx('flex items-center justify-center py-10 text-fg-subtle', className)}>
      <Spinner />
    </div>
  )
}
