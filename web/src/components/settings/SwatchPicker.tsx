import { cx } from '@/components/ui/cx'

/** A row of color presets, then a rainbow one that opens the color picker for any other. */
export default function SwatchPicker({
  label,
  colors,
  value,
  onChange,
}: {
  label: string
  colors: { value: string; label: string }[]
  value: string
  onChange: (color: string) => void
}) {
  const custom = !colors.some((preset) => preset.value.toLowerCase() === value.toLowerCase())
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label={label}>
      {colors.map((preset) => {
        const chosen = preset.value.toLowerCase() === value.toLowerCase()
        return (
          <button
            key={preset.value}
            type="button"
            role="radio"
            aria-checked={chosen}
            aria-label={preset.label}
            title={preset.label}
            onClick={() => onChange(preset.value)}
            className={cx(
              'size-6 rounded-full ring-offset-2 ring-offset-surface transition-shadow',
              chosen ? 'ring-2 ring-foreground' : 'hover:ring-2 hover:ring-border-strong',
            )}
            style={{ backgroundColor: preset.value }}
          />
        )
      })}
      <label
        title="Any color"
        className={cx(
          'relative size-6 cursor-pointer overflow-hidden rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ring-offset-2 ring-offset-surface transition-shadow',
          custom ? 'ring-2 ring-foreground' : 'hover:ring-2 hover:ring-border-strong',
        )}
      >
        <span className="sr-only">Any color</span>
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}
