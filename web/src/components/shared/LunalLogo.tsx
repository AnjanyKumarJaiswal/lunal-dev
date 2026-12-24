import { cx } from '@/components/ui/cx'

/**
 * Lunal's statue, cut out, with an outline all the way round like a sticker:
 * black in light mode, white in dark. `size` is in CSS pixels.
 */
export default function LunalLogo({ size, className }: { size: number; className?: string }) {
  const shared = { alt: '', width: size, height: size, style: { width: size, height: size } }
  return (
    <>
      <img {...shared} src="/logo-cut.webp" className={cx('shrink-0 dark:hidden', className)} />
      <img {...shared} src="/logo-cut-dark.webp" className={cx('hidden shrink-0 dark:block', className)} />
    </>
  )
}
