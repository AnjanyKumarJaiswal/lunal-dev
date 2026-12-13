import { useTheme } from 'next-themes'
import { IconDesktop, IconMoon, IconSun } from '@/icons'
import { cx } from '@/components/ui/cx'
import Segmented from '@/components/ui/Segmented'

type Theme = 'light' | 'dark' | 'system'

/** Fixed to the top-right corner unless `inline`. */
export default function ThemeToggle({ inline = false, className }: { inline?: boolean; className?: string }) {
  const { theme, setTheme } = useTheme()

  return (
    <Segmented<Theme>
      label="Theme"
      size="sm"
      value={(theme as Theme | undefined) ?? 'system'}
      onChange={setTheme}
      className={cx(!inline && 'fixed top-4 right-4 z-40', className)}
      options={[
        { value: 'light', label: 'Light', icon: <IconSun />, iconOnly: true },
        { value: 'dark', label: 'Dark', icon: <IconMoon />, iconOnly: true },
        { value: 'system', label: 'System', icon: <IconDesktop />, iconOnly: true },
      ]}
    />
  )
}
