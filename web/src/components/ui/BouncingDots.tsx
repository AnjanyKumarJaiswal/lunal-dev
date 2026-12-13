import { cx } from './cx'

/** Three dots bouncing one after another: something is still working. */
export default function BouncingDots({ className, label = 'Working' }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cx('inline-flex items-center gap-[3px] text-fg-subtle', className)}>
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          aria-hidden
          className="size-[5px] animate-dot-bounce rounded-full bg-current motion-reduce:animate-pulse"
          style={{ animationDelay: `${dot * 140}ms` }}
        />
      ))}
    </span>
  )
}
