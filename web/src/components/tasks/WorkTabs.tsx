import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { IconAdd, IconClose, IconGlobe } from '@/icons'
import { IconButton } from '@/components/ui/Button'
import { EntryIcon } from '@/components/tasks/fileBits'
import { cx } from '@/components/ui/cx'
import type { EditorTabs } from '@/hooks/useEditorTabs'
import { parseTarget } from '@/lib/gitStatus'

/*
 * The page header's tabs for the editor and the browser, like the chat
 * tabs: each view has its own row (the chats in chat, open files in the
 * editor, pages in the browser).
 */

/** A header tab, styled like the chat tabs. */
export function HeaderTab({
  active,
  label,
  title,
  icon,
  italic,
  dirty,
  onSelect,
  onClose,
  extra,
  ...drag
}: {
  active: boolean
  label: ReactNode
  title: string
  icon: ReactNode
  italic?: boolean
  dirty?: boolean
  onSelect: () => void
  onClose: () => void
  extra?: ReactNode
  draggable?: boolean
  onDragStart?: (event: React.DragEvent) => void
  onDragOver?: (event: React.DragEvent) => void
  onDrop?: () => void
  onDragEnd?: () => void
  onDoubleClick?: () => void
}) {
  return (
    <div
      {...drag}
      // Middle click closes.
      onAuxClick={(event) => event.button === 1 && onClose()}
      className={cx(
        'group relative flex h-8 shrink-0 items-center rounded-lg transition-colors duration-150',
        active ? 'bg-wash-strong text-foreground' : 'text-fg-muted hover:bg-wash hover:text-foreground',
      )}
    >
      <button
        type="button"
        role="tab"
        aria-selected={active}
        title={title}
        onClick={onSelect}
        className="flex h-full items-center gap-2 rounded-lg pr-8 pl-2.5 text-[13.5px] font-medium whitespace-nowrap"
      >
        <span className="flex shrink-0 [&>svg]:size-3.5">{icon}</span>
        <span className={cx('max-w-32 truncate md:max-w-[180px]', italic && 'italic')}>{label}</span>
        {extra}
      </button>
      <button
        type="button"
        aria-label={`Close ${title}`}
        title="Close"
        onClick={onClose}
        className={cx(
          'group/close absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded-md hover:bg-danger-soft hover:text-danger',
          dirty || active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
        )}
      >
        {dirty ? (
          <>
            <span className="size-2 rounded-full bg-foreground group-hover/close:hidden" />
            <IconClose className="hidden size-3.5 group-hover/close:block" />
          </>
        ) : (
          <IconClose className="size-3.5" />
        )}
      </button>
    </div>
  )
}

/** The open files as header tabs: preview ones italic, unsaved ones dotted, draggable to reorder. */
export function FileTabs({ tabs, showing, onSelect }: { tabs: EditorTabs; showing: boolean; onSelect: (target: string) => void }) {
  const [dragging, setDragging] = useState<string | null>(null)
  // Two open files with one name show their folders.
  const names = new Map<string, number>()
  for (const tab of tabs.tabs) {
    const name = parseTarget(tab.target).path.split('/').pop()!
    names.set(name, (names.get(name) ?? 0) + 1)
  }

  return tabs.tabs.map((tab) => {
    const { path, diff } = parseTarget(tab.target)
    const name = path.split('/').pop()!
    const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : ''
    const side = diff === 'working' ? ' (Working Tree)' : diff === 'staged' ? ' (Index)' : ''
    return (
      <HeaderTab
        key={tab.target}
        active={showing && tab.target === tabs.active}
        title={`${path}${side}`}
        icon={<EntryIcon name={name} />}
        italic={tab.preview}
        dirty={tabs.dirty.has(tab.target)}
        label={
          <>
            {name}
            {side && <span className="font-normal text-fg-subtle">{side}</span>}
          </>
        }
        extra={
          names.get(name)! > 1 && folder ? <span className="max-w-24 truncate text-[12px] font-normal text-fg-subtle">{folder}</span> : null
        }
        onSelect={() => onSelect(tab.target)}
        onClose={() => tabs.close([tab.target])}
        onDoubleClick={() => tabs.pin(tab.target)}
        draggable
        onDragStart={(event) => {
          setDragging(tab.target)
          event.dataTransfer.effectAllowed = 'move'
        }}
        onDragOver={(event) => dragging && event.preventDefault()}
        onDrop={() => dragging && tabs.move(dragging, tab.target)}
        onDragEnd={() => setDragging(null)}
      />
    )
  })
}

/**
 * Scrolls a row of tabs sideways to show the selected one when it changes (a new
 * tab, picked elsewhere), if it's out of sight. On a phone few tabs fit.
 */
export function useSelectedTabInView(list: RefObject<HTMLElement | null>, selected: string | null | undefined) {
  useEffect(() => {
    const row = list.current
    const tab = row?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.parentElement
    if (!row || !tab) return
    const rowRect = row.getBoundingClientRect()
    const tabRect = tab.getBoundingClientRect()
    if (tabRect.left < rowRect.left) row.scrollBy({ left: tabRect.left - rowRect.left - 8, behavior: 'smooth' })
    else if (tabRect.right > rowRect.right) row.scrollBy({ left: tabRect.right - rowRect.right + 8, behavior: 'smooth' })
  }, [list, selected])
}

/** A row of header tabs, with a + after them when `onAdd` is given. `selected` is kept in sight. */
export function TabStrip({
  label,
  addLabel,
  onAdd,
  selected,
  children,
}: {
  label: string
  addLabel?: string
  onAdd?: () => void
  selected?: string | null
  children: ReactNode
}) {
  const listRef = useRef<HTMLDivElement>(null)
  useSelectedTabInView(listRef, selected)
  return (
    <div className="flex min-w-0 items-center gap-1">
      <div ref={listRef} role="tablist" aria-label={label} className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
        {children}
      </div>
      {onAdd && (
        <IconButton label={addLabel ?? 'New'} size="sm" onClick={onAdd} className="shrink-0">
          <IconAdd />
        </IconButton>
      )}
    </div>
  )
}

/** A page's favicon, or a globe when it has none. */
export function Favicon({ src }: { src: string | null }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (!src || failed === src) return <IconGlobe />
  return <img src={src} alt="" onError={() => setFailed(src)} className="size-3.5 rounded-[2px] object-contain" />
}
