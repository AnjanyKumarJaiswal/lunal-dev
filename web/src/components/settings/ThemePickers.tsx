import { useTheme } from 'next-themes'
import { cx } from '@/components/ui/cx'
import { COLOR_THEMES, setColorTheme, themeById, useColorTheme, type Palette } from '@/lib/colorTheme'

const mix = (a: string, percent: number, b: string) => `color-mix(in srgb, ${a} ${percent}%, ${b})`

/** A tiny window in a palette's colors: the sidebar, the page with two lines of text, and the task box. */
function Preview({ palette }: { palette: Palette }) {
  const line = (percent: number, width: string) => (
    <span className="block h-[3px] rounded-full" style={{ width, background: mix(palette.foreground, percent, palette.background) }} />
  )
  return (
    <span className="flex size-full" style={{ background: palette.sidebar }}>
      <span className="w-[20%] p-1.5">
        <span className="block h-1.5 w-full rounded-full" style={{ background: mix(palette.foreground, 18, palette.sidebar) }} />
      </span>
      <span
        className="my-1.5 mr-1.5 flex flex-1 flex-col gap-1 rounded-[4px] p-2"
        style={{ background: palette.background, boxShadow: `0 0 0 0.5px ${mix(palette.foreground, 14, palette.background)}` }}
      >
        <span className="mb-1 ml-auto block h-1.5 w-1/3 rounded-full" style={{ background: mix(palette.foreground, 14, palette.background) }} />
        {line(45, '70%')}
        {line(30, '45%')}
        <span
          className="mt-auto flex h-3 items-center justify-end rounded-[4px] px-1"
          style={{ background: palette.surface, boxShadow: `0 0 0 0.5px ${mix(palette.foreground, 18, palette.surface)}` }}
        >
          <span className="size-1.5 rounded-[2px]" style={{ background: palette.accent }} />
        </span>
      </span>
    </span>
  )
}

const tileClass = (chosen: boolean) =>
  cx(
    'relative block aspect-[3/2] w-full overflow-hidden rounded-lg transition-shadow duration-150',
    chosen ? 'shadow-[0_0_0_1.5px_var(--brand)]' : 'shadow-[0_0_0_var(--hairline)_var(--border)] hover:shadow-[0_0_0_1px_var(--border-strong)]',
  )

type Mode = 'system' | 'light' | 'dark'

/** Light, dark or the system's, each shown as a little window in the current theme. */
export function ModePicker() {
  const { theme, setTheme } = useTheme()
  const colors = themeById(useColorTheme())
  const mode = (theme as Mode | undefined) ?? 'system'
  const options: { value: Mode; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ]
  return (
    <div role="radiogroup" aria-label="Mode" className="grid w-[300px] shrink-0 grid-cols-3 gap-2.5 max-sm:w-[220px]">
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={mode === option.value} onClick={() => setTheme(option.value)} className="group text-center">
          <span className={tileClass(mode === option.value)}>
            {option.value === 'system' ? (
              <>
                <Preview palette={colors.light} />
                <span className="absolute inset-0 [clip-path:inset(0_0_0_50%)]">
                  <Preview palette={colors.dark} />
                </span>
              </>
            ) : (
              <Preview palette={option.value === 'light' ? colors.light : colors.dark} />
            )}
          </span>
          <span
            className={cx(
              'mt-1.5 block text-[12.5px] font-medium transition-colors',
              mode === option.value ? 'text-foreground' : 'text-fg-subtle group-hover:text-foreground',
            )}
          >
            {option.label}
          </span>
        </button>
      ))}
    </div>
  )
}

/** Every color theme, each in the mode you're in. */
export function ThemeGallery() {
  const chosen = useColorTheme()
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 md:grid-cols-5">
      {COLOR_THEMES.map((theme) => (
        <button
          key={theme.id}
          type="button"
          role="radio"
          aria-checked={chosen === theme.id}
          onClick={() => setColorTheme(theme.id)}
          className="group text-center"
        >
          <span className={tileClass(chosen === theme.id)}>
            <Preview palette={dark ? theme.dark : theme.light} />
          </span>
          <span
            className={cx(
              'mt-1.5 block text-[12.5px] font-medium transition-colors',
              chosen === theme.id ? 'text-foreground' : 'text-fg-subtle group-hover:text-foreground',
            )}
          >
            {theme.name}
            {theme.darkOnly && !dark && <span className="font-normal text-fg-faint"> · dark only</span>}
          </span>
        </button>
      ))}
    </div>
  )
}
