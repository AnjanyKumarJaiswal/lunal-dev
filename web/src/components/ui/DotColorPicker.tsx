import { useEffect, useRef, useState } from 'react'
import { cx } from '@/components/ui/cx'
import { DOT_COLORS, setBackground } from '@/lib/background'

/**
 * The dot background's color: the chosen one, which opens into every choice on hover,
 * or on a tap (touch screens, where Safari doesn't focus a tapped button). Place it with `className`.
 */
export default function DotColorPicker({ color, className }: { color: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  // A tap anywhere else closes it.
  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const custom = !DOT_COLORS.some((preset) => same(preset.value, color))
  // Each choice is a dot inside a round hit area; the chosen one gets a ring inside that area, so nothing spills out.
  const choice = (chosen: boolean) =>
    cx(
      'relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-full transition-colors',
      chosen ? 'ring-1 ring-foreground/50 ring-inset' : 'hover:bg-surface-hover',
    )
  const dot = 'size-3.5 rounded-full'
  return (
    <div
      ref={rootRef}
      className={cx(
        'group z-20 flex items-center rounded-full border border-border bg-surface/90 p-1 shadow-card backdrop-blur',
        className,
      )}
    >
      <div
        role="radiogroup"
        aria-label="Dot color"
        className={cx(
          'flex items-center overflow-hidden transition-[max-width,opacity] duration-200 ease-soft group-focus-within:max-w-72 group-focus-within:opacity-100 group-hover:max-w-72 group-hover:opacity-100 motion-reduce:transition-none',
          open ? 'max-w-72 opacity-100' : 'max-w-0 opacity-0',
        )}
      >
        <div className="flex items-center gap-0.5 pr-1">
          {DOT_COLORS.map((preset) => {
            const chosen = same(preset.value, color)
            return (
              <button
                key={preset.value}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={preset.label}
                title={preset.label}
                onClick={() => setBackground({ color: preset.value })}
                className={choice(chosen)}
              >
                <span className={dot} style={{ backgroundColor: preset.value }} />
              </button>
            )
          })}
          <label title="Any color" className={choice(custom)}>
            <span className={cx(dot, 'bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]')} />
            <span className="sr-only">Any color</span>
            <input
              type="color"
              value={color}
              onChange={(event) => setBackground({ color: event.target.value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        </div>
      </div>
      <button
        type="button"
        aria-label="Dot color"
        aria-expanded={open}
        title="Dot color"
        onClick={() => setOpen((value) => !value)}
        className="grid size-6 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-hover"
      >
        <span className="size-4 rounded-full" style={{ backgroundColor: color }} />
      </button>
    </div>
  )
}
