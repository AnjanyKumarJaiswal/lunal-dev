import { Fragment } from 'react'
import { cx } from '@/components/ui/cx'
import { shortcutChords } from '@/lib/shortcuts/keys'

/** A shortcut as keycaps: ⌘ K, or G then C for a sequence. */
export default function Kbd({ shortcut, className }: { shortcut: string; className?: string }) {
  return (
    <kbd className={cx('inline-flex items-center gap-0.5 font-sans', className)}>
      {shortcutChords(shortcut).map((parts, chord) => (
        <Fragment key={chord}>
          {chord > 0 && <span className="px-1 text-[11.5px] font-normal text-fg-subtle">then</span>}
          {parts.map((part, index) => (
            <span
              key={index}
              className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[5px] bg-wash px-1.5 text-[12px] font-medium text-fg-muted shadow-[inset_0_0_0_var(--hairline)_var(--border),0_1px_0_var(--border)]"
            >
              {part}
            </span>
          ))}
        </Fragment>
      ))}
    </kbd>
  )
}
