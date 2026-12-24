import { cx } from '@/components/ui/cx'

/**
 * Lunal's statue, cut out, with an outline all the way round like a sticker:
 * black in light mode, white in dark. `size` is in CSS pixels; up to 28 it's
 * the version with a thicker outline, which still reads that small.
 */
export default function LunalLogo({ size, className }: { size: number; className?: string }) {
  const file = size <= 28 ? '/logo-cut-small' : '/logo-cut'
  const shared = { alt: '', width: size, height: size, style: { width: size, height: size } }
  return (
    <>
      <img {...shared} src={`${file}.webp`} className={cx('shrink-0 dark:hidden', className)} />
      <img {...shared} src={`${file}-dark.webp`} className={cx('hidden shrink-0 dark:block', className)} />
    </>
  )
}
