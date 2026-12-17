import { IconChevronRight } from '@/icons'
import { fetchIcon, useFileIcons } from '@/lib/fileIcons'

/** A file's or folder's Material icon; an empty space of the same size until the icons load. */
export function EntryIcon({ name, folder, open = false }: { name: string; folder?: boolean; open?: boolean }) {
  const icons = useFileIcons()
  if (!icons) return <span className="size-4 shrink-0" />
  // A shut folder's open icon too, so opening it doesn't blink.
  if (folder && !open) fetchIcon(icons.folder(name, true))
  return (
    <img
      src={folder ? icons.folder(name, open) : icons.file(name)}
      alt=""
      aria-hidden
      draggable={false}
      className="size-4 shrink-0"
    />
  )
}

/** Three plain pulsing lines while files load. */
const SKELETON = [62, 44, 54]

export function TreeSkeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading files" className="flex animate-pulse flex-col gap-px px-1.5 py-1.5">
      {SKELETON.map((width, index) => (
        <li key={index} className="flex h-[22px] items-center px-2">
          <span className="h-2.5 rounded-full bg-wash-strong" style={{ width: `${width}%` }} />
        </li>
      ))}
    </ul>
  )
}

/** Breadcrumbs: the folders, then the file with its icon. */
export function Breadcrumbs({ path, suffix }: { path: string; suffix?: string }) {
  const parts = path.split('/')
  const name = parts.pop()!
  return (
    <nav aria-label="Breadcrumbs" className="flex min-w-0 items-center gap-0.5 overflow-hidden text-[12.5px] whitespace-nowrap text-fg-muted">
      {parts.map((part, index) => (
        <span key={index} className="flex shrink items-center gap-0.5 truncate">
          <span className="truncate">{part}</span>
          <IconChevronRight className="size-3.5 shrink-0 text-fg-faint" />
        </span>
      ))}
      <span className="flex shrink-0 items-center gap-1 text-foreground">
        <EntryIcon name={name} />
        {name}
        {suffix && <span className="text-fg-subtle italic">{suffix}</span>}
      </span>
    </nav>
  )
}

const glyph = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

/** The explorer toolbar's glyphs. */
export const NewFileGlyph = () => (
  <svg {...glyph}>
    <path d="M9 2.5H4.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3.5M9 2.5l3 3V8M9 2.5v3h3" />
    <path d="M12 10v4M10 12h4" />
  </svg>
)

export const NewFolderGlyph = () => (
  <svg {...glyph}>
    <path d="M8 12.5H2.5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3l1.5 1.5h5.5a1 1 0 0 1 1 1V8" />
    <path d="M12 10v4M10 12h4" />
  </svg>
)

export const CollapseAllGlyph = () => (
  <svg {...glyph}>
    <path d="M4.5 4.5V3.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1" />
    <rect x="2.5" y="4.5" width="9" height="9" rx="1" />
    <path d="M5 9h4" />
  </svg>
)
