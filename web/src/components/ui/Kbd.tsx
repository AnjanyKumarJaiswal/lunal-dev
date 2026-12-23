import { Fragment } from 'react'
import { cx } from '@/components/ui/cx'
import { heldParts, shortcutCaps, type HeldKeys } from '@/lib/shortcuts/keys'

/**
 * A shortcut as keycaps: ⌘ K, or G then C for a sequence. With `held`, the caps
 * of keys held down look pressed; `active` lights them all up (just pressed).
 */
export default function Kbd({
  shortcut,
  active = false,
  held,
  className,
}: {
  shortcut: string
  active?: boolean
  held?: HeldKeys
  className?: string
}) {
  return (
    <kbd className={cx('inline-flex items-center gap-0.5 font-sans', className)}>
      {shortcutCaps(shortcut).map(({ chord, caps }, step) => {
        const down = chord && held ? heldParts(chord, held) : null
        return (
          <Fragment key={step}>
            {step > 0 && <span className="px-1 text-[11.5px] font-normal text-fg-subtle">then</span>}
            {caps.map((cap, index) => {
              const pressed = !active && !!down?.has(cap.part)
              return (
                <span
                  key={index}
                  className={cx(
                    'inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[5px] px-1.5 text-[12px] font-medium transition-[color,background-color,box-shadow,translate] duration-100',
                    active
                      ? 'bg-success-soft text-success shadow-[inset_0_0_0_var(--hairline)_currentColor,0_1px_0_currentColor]'
                      : pressed
                        ? 'translate-y-px bg-wash-strong text-foreground shadow-[inset_0_0_0_var(--hairline)_var(--border-strong)]'
                        : 'bg-wash text-fg-muted shadow-[inset_0_0_0_var(--hairline)_var(--border),0_1px_0_var(--border)]',
                  )}
                >
                  {cap.label}
                </span>
              )
            })}
          </Fragment>
        )
      })}
    </kbd>
  )
}
