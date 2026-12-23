import { cx } from './cx'

/** Plain pulsing lines while something loads, one per width (a percentage). */
export default function Skeleton({ widths, className, lineClassName }: { widths: number[]; className?: string; lineClassName?: string }) {
  return (
    <div aria-hidden className={cx('flex animate-pulse flex-col', className)}>
      {widths.map((width, index) => (
        // A clear gray in every theme (mixed from the text color): the washes read as near black on dark surfaces.
        <span
          key={index}
          className={cx('h-2.5 rounded-full bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]', lineClassName)}
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  )
}
