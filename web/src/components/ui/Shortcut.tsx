import { cx } from './cx'
import { formatShortcut } from '@/lib/shortcuts/keys'

/**
 * A keyboard shortcut beside a control, as plain faint text ("⌘⇧O"), never
 * keycaps. Keycaps are only for the Keyboard shortcuts page, where they're edited.
 */
export default function Shortcut({ keys, className }: { keys: string; className?: string }) {
  // Not on a touch screen: there are no keys to press.
  return (
    <kbd className={cx('shrink-0 font-sans text-[12px] font-normal tracking-[0.02em] text-fg-faint touch:hidden', className)}>
      {formatShortcut(keys)}
    </kbd>
  )
}
