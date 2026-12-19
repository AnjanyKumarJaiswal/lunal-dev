import type { ReactNode } from 'react'

/**
 * A sidebar panel with nothing to show, or that couldn't load: an icon, a short title and a
 * line under it, centered near the top (like the sidebar's "No threads yet").
 */
export default function PanelNote({ icon, title, hint }: { icon: ReactNode; title: string; hint?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 px-6 pt-12 pb-6 text-center">
      <span className="flex text-fg-subtle [&_svg]:size-5.5">{icon}</span>
      <p className="text-[13px] font-medium text-fg-muted">{title}</p>
      {hint && <p className="-mt-1.5 text-[12.5px] leading-5 text-balance text-fg-faint">{hint}</p>}
    </div>
  )
}
