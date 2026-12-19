import { useState, type ReactNode } from 'react'
import { IconCheck, IconChevronDown, IconSearch } from '@/icons'
import Menu, { MenuItem, MenuSeparator } from '@/components/ui/Menu'
import { cx } from '@/components/ui/cx'

export interface ChipOption<T extends string> {
  value: T
  label: string
  /** Muted text after the label, like "read-only". */
  hint?: string
  /** Shown but can't be picked (not available yet). */
  disabled?: boolean
  /** Before the label in the menu. */
  icon?: ReactNode
}

/**
 * A quiet picker in the composer's footer: reads as text with a chevron until
 * hovered, and opens the app's menu (not the browser's select). Long lists get
 * a search field.
 */
export default function ChipSelect<T extends string>({
  label,
  icon,
  value,
  options,
  onChange,
  searchable = false,
  menuWidth = 'w-56',
  mono = false,
  variant = 'chip',
  small = false,
  placeholder = 'Pick one',
  actions,
}: {
  /** What it picks, for screen readers and the tooltip. */
  label: string
  icon?: ReactNode
  value: T
  options: ChipOption<T>[]
  onChange: (value: T) => void
  searchable?: boolean
  menuWidth?: string
  mono?: boolean
  /** `field`: a full-width input-like box, for forms. */
  variant?: 'chip' | 'field'
  /** The field variant at 32px, beside small buttons. */
  small?: boolean
  placeholder?: string
  /** Last rows that do something else, like "New environment". */
  actions?: { label: string; icon?: ReactNode; onSelect: () => void }[]
}) {
  const [query, setQuery] = useState('')
  const current = options.find((option) => option.value === value)
  const shown = query
    ? options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase()))
    : options

  return (
    // min-w-0: in a row (the task box's tray) it can shrink, its label truncated.
    <Menu
      align="start"
      className="min-w-0"
      width={menuWidth}
      onOpenChange={(open) => !open && setQuery('')}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={`${label}: ${current?.label ?? 'none'}`}
          title={label}
          className={
            variant === 'field'
              ? cx(
                  'field group/chip flex w-full items-center gap-2 text-left [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-fg-subtle',
                  small && 'field-sm',
                )
              : cx(
                  'group/chip flex h-7 max-w-56 min-w-0 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-fg-muted transition-colors',
                  'hover:bg-wash hover:text-foreground aria-expanded:bg-wash aria-expanded:text-foreground [&>svg]:size-3.5 [&>svg]:shrink-0',
                )
          }
        >
          {icon}
          <span className={cx('min-w-0 flex-1 truncate', mono && 'font-mono', !current && variant === 'field' && 'text-fg-subtle')}>
            {current?.label ?? placeholder}
          </span>
          <IconChevronDown className="size-3! text-fg-subtle transition-transform duration-200 ease-soft group-aria-expanded/chip:rotate-180" />
        </button>
      )}
    >
      {searchable && (
        <div className="mb-[5px] flex h-[34px] items-center gap-2 border-b border-border px-2.5 pb-[5px]">
          <IconSearch className="size-3.5 shrink-0 text-fg-subtle" />
          <input
            data-autofocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || !shown[0]) return
              event.preventDefault()
              // Picks the first match, the way a click on its row would.
              event.currentTarget.closest('[role="menu"]')?.querySelector<HTMLElement>('[role="menuitem"]')?.click()
            }}
            placeholder={`Search ${label.toLowerCase()}…`}
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-fg-subtle"
          />
        </div>
      )}
      <div className="-m-[5px] max-h-72 overflow-y-auto p-[5px]">
        {shown.map((option) => (
          <MenuItem
            key={option.value}
            onSelect={() => onChange(option.value)}
            disabled={option.disabled}
            icon={option.icon}
            hint={option.value === value ? <IconCheck className="size-3.5 text-foreground" /> : undefined}
          >
            <span className={mono ? 'font-mono text-[13px]' : undefined}>{option.label}</span>
            {option.hint && <span className="ml-1.5 text-[12px] font-normal text-fg-subtle">{option.hint}</span>}
          </MenuItem>
        ))}
        {shown.length === 0 && <p className="px-2.5 py-2 text-[13px] text-fg-subtle">Nothing matches.</p>}
      </div>
      {actions && actions.length > 0 && (
        <>
          <MenuSeparator />
          {actions.map((action) => (
            <MenuItem key={action.label} icon={action.icon} onSelect={action.onSelect}>
              {action.label}
            </MenuItem>
          ))}
        </>
      )}
    </Menu>
  )
}
