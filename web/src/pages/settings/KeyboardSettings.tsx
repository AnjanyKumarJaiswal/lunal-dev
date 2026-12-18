import { useEffect, useRef, useState } from 'react'
import { IconMore, IconSearch } from '@/icons'
import { cardClass, SettingsFrame, SettingsSection } from '@/components/settings/SettingsFrame'
import Badge from '@/components/ui/Badge'
import Button, { IconButton } from '@/components/ui/Button'
import { cx } from '@/components/ui/cx'
import Kbd from '@/components/ui/Kbd'
import Menu, { MenuItem, MenuSeparator } from '@/components/ui/Menu'
import Segmented from '@/components/ui/Segmented'
import { useUpdateSettings } from '@/hooks/useSettings'
import { apiErrorMessage } from '@/lib/apiError'
import { AREA_LABELS, AREAS, COMMAND_IDS, COMMANDS, commandInfo, type Area, type CommandId } from '@/lib/shortcuts/commands'
import { formatShortcut, isBrowserReserved, isMac, normalizeShortcut, parseSequence, parseShortcut, shortcutFromEvent, typesText } from '@/lib/shortcuts/keys'
import {
  commandsUsing,
  getKeybindingOverrides,
  isCustomized,
  keysClash,
  keysFor,
  setKeybindingOverrides,
  useKeybindingsVersion,
  type KeybindingOverrides,
} from '@/lib/shortcuts/store'
import { toast } from '@/lib/toast'

/** Which key is being recorded: one of a command's keys, or a new one (index null). */
type Editing = { id: CommandId; index: number | null }
/** A recorded key waiting for a yes: it's taken, or the browser keeps it. */
type Pending = Editing & { key: string; taken: CommandId[]; reserved: boolean }

/** The page's sections, by the part of the app a shortcut is for. */
type Section = Area
const SECTIONS: Section[] = ['app', 'chat', 'editor', 'terminal']
const SECTION_TITLES: Record<Section, string> = { app: 'Across the app', chat: 'Chat', editor: 'Editor', terminal: 'Terminal' }

/** The section a command is listed in: the chat's and the editor's own commands, then the rest. */
const sectionOf = (id: CommandId): Section => {
  const info = commandInfo(id)
  if (info.group === 'Chat') return 'chat'
  if (info.group === 'Editor') return 'editor'
  return info.areas.includes('app') ? 'app' : info.areas[0]!
}

/** Where a command's keys work, as short badges: "Everywhere", or each part. */
const areaBadges = (id: CommandId) => {
  const { areas } = commandInfo(id)
  return areas.length === AREAS.length ? ['Everywhere'] : areas.map((area) => AREA_LABELS[area])
}

/** When a command's keys work, in words, beyond where: "in a task", "not while typing". */
const whenText = (id: CommandId) => {
  const typing = keysFor(id).some((key) => parseSequence(key)?.some(typesText)) ? 'not while typing' : null
  return [commandInfo(id).note, typing].filter(Boolean).join(' · ')
}

/** Keys of commands that don't work in an area: there, the area keeps them (the editor's ⌘K …). Only keys with ⌘/Ctrl/Alt: others type. */
const keysLeftTo = (area: Area) =>
  COMMAND_IDS.filter((id) => !commandInfo(id).areas.includes(area)).flatMap((id) =>
    keysFor(id).filter((key) => !parseSequence(key)?.some(typesText)),
  )

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((key, index) => normalizeShortcut(key) === normalizeShortcut(b[index]!))

export default function KeyboardSettings() {
  useKeybindingsVersion()
  const update = useUpdateSettings()
  const [query, setQuery] = useState('')
  const [area, setArea] = useState<Section | 'all'>('all')
  /** With an area chosen, also list the shortcuts from other sections that work there. */
  const [shared, setShared] = useState(false)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)

  /** Saves the user's changes: here at once, then to their settings (put back if that fails). */
  const save = (next: KeybindingOverrides) => {
    setKeybindingOverrides(next)
    update.mutate(
      { keybindings: next as Record<string, string[]> },
      { onError: (error) => toast.error("Couldn't save the shortcut", { description: apiErrorMessage(error) }) },
    )
  }
  /** A command's keys set to these, in `next` (keys equal to its defaults count as unchanged). */
  const withKeys = (next: KeybindingOverrides, id: CommandId, keys: string[]) => {
    if (same(keys, COMMANDS[id].keys)) delete next[id]
    else next[id] = keys
  }

  const apply = ({ id, index, key, taken }: Pending) => {
    const next = { ...getKeybindingOverrides() }
    // The keys leave the commands that had them.
    for (const other of taken) withKeys(next, other, keysFor(other).filter((k) => !keysClash(k, key)))
    const keys = [...keysFor(id)]
    if (index === null) keys.push(key)
    else keys[index] = key
    withKeys(next, id, [...new Set(keys)])
    save(next)
    setPending(null)
  }

  const recorded = (key: string) => {
    if (!editing) return
    const { id, index } = editing
    setEditing(null)
    if (index !== null && normalizeShortcut(keysFor(id)[index]!) === normalizeShortcut(key)) return
    const next: Pending = { id, index, key, taken: commandsUsing(key, id), reserved: isBrowserReserved(key) }
    if (next.taken.length || next.reserved) setPending(next)
    else apply(next)
  }

  const removeKey = (id: CommandId, index: number) => {
    const next = { ...getKeybindingOverrides() }
    withKeys(
      next,
      id,
      keysFor(id).filter((_, i) => i !== index),
    )
    save(next)
  }
  const reset = (id: CommandId) => {
    const next = { ...getKeybindingOverrides() }
    delete next[id]
    save(next)
  }
  const customized = COMMAND_IDS.filter(isCustomized)

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (id: CommandId) => {
    const info = commandInfo(id)
    const text = `${info.label} ${SECTION_TITLES[sectionOf(id)]} ${areaBadges(id).join(' ')} ${whenText(id)} ${keysFor(id).map((key) => formatShortcut(key)).join(' ')} ${keysFor(id).join(' ')}`
    return words.every((word) => text.toLowerCase().includes(word))
  }
  const shown = COMMAND_IDS.filter(matches)
  const sections = area === 'all' ? SECTIONS : [area]
  /** Shortcuts from other sections that also work in the chosen area. */
  const alsoHere = area !== 'all' && shared ? shown.filter((id) => sectionOf(id) !== area && commandInfo(id).areas.includes(area)) : []

  const row = (id: CommandId) => (
    <CommandRow
      key={id}
      id={id}
      editing={editing?.id === id ? editing.index : undefined}
      pending={pending?.id === id ? pending : null}
      onEdit={(index) => {
        setPending(null)
        setEditing({ id, index })
      }}
      onRecorded={recorded}
      onCancel={() => setEditing(null)}
      onRemove={(index) => removeKey(id, index)}
      onRemoveAll={() => {
        const next = { ...getKeybindingOverrides() }
        withKeys(next, id, [])
        save(next)
      }}
      onReset={() => reset(id)}
      onConfirm={() => pending && apply(pending)}
      onDismiss={() => setPending(null)}
    />
  )

  /** What a section says about the keys its area keeps for itself. */
  const sectionNote = (section: Section) => {
    if (section === 'editor') {
      const kept = keysLeftTo('editor')
      return kept.length ? <KeyList lead="In the editor these keys stay the editor's:" keys={kept} /> : null
    }
    if (section === 'terminal') {
      const here = COMMAND_IDS.filter((id) => commandInfo(id).areas.includes('terminal')).flatMap(keysFor)
      return (
        <>
          The terminal keeps its keys for the shell (Ctrl+C, Ctrl+R, Esc …).{' '}
          {here.length ? <KeyList lead="Only these work while it has focus:" keys={here} /> : 'No shortcuts work while it has focus.'}
        </>
      )
    }
    return section === 'app' ? 'Work wherever focus is, unless a row says otherwise.' : 'For the agent chat and the message box.'
  }

  return (
    <SettingsFrame
      title="Keyboard shortcuts"
      description={
        <>
          Click a shortcut to change it, and press the keys you want: one key with {isMac ? '⌘, Ctrl or Option' : 'Ctrl or Alt'}, or two keys in a row like G
          then C. Single keys work when you're not typing; Esc leaves the message box. A shortcut works in the parts of the app it
          lists, so the same keys can do one thing in the chat and another in the editor. Your shortcuts follow your account to
          every browser.{' '}
          {keysFor('commandPalette.open')[0] && (
            <>
              Press <Kbd shortcut={keysFor('commandPalette.open')[0]!} className="align-middle" /> to find any command by name.
            </>
          )}
        </>
      }
    >
      <div className="mt-8 flex items-center gap-2">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-surface px-3 text-fg-subtle shadow-card focus-within:shadow-control-focus">
          <IconSearch className="size-4 shrink-0" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setQuery('')}
            placeholder="Search shortcuts"
            aria-label="Search shortcuts"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-fg-subtle"
          />
        </label>
        {customized.length > 0 && (
          <Button size="sm" onClick={() => save({})}>
            Reset all
          </Button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Segmented<Section | 'all'>
          label="Where shortcuts work"
          size="sm"
          value={area}
          onChange={setArea}
          options={[{ value: 'all', label: 'All' }, ...SECTIONS.map((value) => ({ value, label: SECTION_TITLES[value] }))]}
        />
        {area !== 'all' && (
          <Button size="sm" variant="ghost" aria-pressed={shared} onClick={() => setShared(!shared)}>
            {shared ? 'Hide shared shortcuts' : 'Show shared shortcuts'}
          </Button>
        )}
      </div>

      {shown.length === 0 && <p className="mt-8 text-center text-[13px] text-fg-subtle">No shortcuts match.</p>}
      {shown.length > 0 &&
        sections.map((section) => {
          const ids = shown.filter((id) => sectionOf(id) === section)
          // The terminal has no commands of its own: its section is just the note, shown when not searching.
          if (!ids.length && (section !== 'terminal' || words.length)) return null
          return (
            <SettingsSection key={section} title={SECTION_TITLES[section]} description={sectionNote(section)} className="first:mt-8">
              {ids.length > 0 && <div className={`${cardClass} divide-y divide-border`}>{ids.map(row)}</div>}
            </SettingsSection>
          )
        })}
      {alsoHere.length > 0 && area !== 'all' && (
        <SettingsSection title={`Also in the ${SECTION_TITLES[area].toLowerCase()}`} description="Shortcuts from other sections that work here too.">
          <div className={`${cardClass} divide-y divide-border`}>{alsoHere.map(row)}</div>
        </SettingsSection>
      )}
    </SettingsFrame>
  )
}

function CommandRow({
  id,
  editing,
  pending,
  onEdit,
  onRecorded,
  onCancel,
  onRemove,
  onRemoveAll,
  onReset,
  onConfirm,
  onDismiss,
}: {
  id: CommandId
  /** The key being recorded: its index, null for a new one, undefined when none is. */
  editing: number | null | undefined
  pending: Pending | null
  onEdit: (index: number | null) => void
  onRecorded: (key: string) => void
  onCancel: () => void
  onRemove: (index: number) => void
  onRemoveAll: () => void
  onReset: () => void
  onConfirm: () => void
  onDismiss: () => void
}) {
  const info = commandInfo(id)
  const keys = keysFor(id)
  const custom = isCustomized(id)

  return (
    <div className="px-4">
      <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="flex items-center gap-2 text-sm font-medium tracking-[-0.01em]">
            {info.label}
            {custom && <span className="rounded-full bg-wash px-1.5 text-[11px] font-medium text-fg-subtle">Changed</span>}
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[12.5px] leading-5 text-fg-muted">
            {areaBadges(id).map((label) => (
              <Badge key={label}>{label}</Badge>
            ))}
            {whenText(id) && <span>{whenText(id)}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {keys.map((key, index) =>
            editing === index ? (
              <Recorder key={index} onRecorded={onRecorded} onCancel={onCancel} />
            ) : (
              <button
                key={index}
                type="button"
                onClick={() => onEdit(index)}
                title="Change shortcut"
                aria-label={`${info.label}: ${formatShortcut(key)}. Change`}
                className="rounded-[7px] p-0.5 transition-colors hover:bg-wash focus-visible:shadow-control-focus focus-visible:outline-none"
              >
                <Kbd shortcut={key} />
              </button>
            ),
          )}
          {editing === null && <Recorder onRecorded={onRecorded} onCancel={onCancel} />}
          {!keys.length && editing !== null && (
            <button
              type="button"
              onClick={() => onEdit(null)}
              className="h-7 rounded-[6px] px-2 text-[13px] text-fg-subtle transition-colors hover:bg-wash hover:text-foreground"
            >
              Add shortcut
            </button>
          )}
          <Menu
            trigger={(props) => (
              <IconButton label={`${info.label} options`} size="xs" {...props}>
                <IconMore />
              </IconButton>
            )}
          >
            <MenuItem onSelect={() => onEdit(null)} disabled={keys.length >= 4}>
              Add shortcut
            </MenuItem>
            {keys.length > 1 &&
              keys.map((key, index) => (
                <MenuItem key={key} onSelect={() => onRemove(index)}>
                  Remove {formatShortcut(key)}
                </MenuItem>
              ))}
            <MenuItem onSelect={onRemoveAll} disabled={!keys.length}>
              {keys.length > 1 ? 'Remove all' : 'Remove shortcut'}
            </MenuItem>
            <MenuSeparator />
            <MenuItem onSelect={onReset} disabled={!custom}>
              Reset to default
            </MenuItem>
          </Menu>
        </div>
      </div>
      {pending && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-wash px-3 py-2 text-[13px] leading-5">
          <p className="min-w-0 flex-1 basis-60 text-fg-muted">
            <Kbd shortcut={pending.key} className="mr-1 align-middle" />
            {pending.taken.length > 0 && (
              <>is already used by {pending.taken.map((other) => COMMANDS[other].label).join(', ')}, in the same part of the app. </>
            )}
            {pending.reserved && <>Your browser usually keeps this shortcut for itself, so it may not reach Lunal.</>}
          </p>
          <div className="flex shrink-0 gap-1.5">
            <Button size="xs" variant="ghost" onClick={onDismiss}>
              Cancel
            </Button>
            <Button size="xs" variant="primary" onClick={onConfirm}>
              {pending.taken.length ? 'Replace' : 'Use anyway'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** How long, after a key that types something, a second key may follow to make a sequence ("g c"). */
const SEQUENCE_MS = 1200

/** Listens for the keys of a new shortcut, or a two-key sequence. Escape (alone) or leaving it cancels. */
function Recorder({ onRecorded, onCancel }: { onRecorded: (key: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [held, setHeld] = useState('')
  /** The first key of a sequence, waiting for a second. */
  const [first, setFirst] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    ref.current?.focus()
    return () => clearTimeout(timer.current)
  }, [])

  return (
    <span
      ref={ref}
      tabIndex={0}
      role="textbox"
      aria-label="Press the new shortcut's keys. Escape cancels."
      data-keybinding-capture
      onBlur={onCancel}
      onKeyDown={(event) => {
        const plain = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
        // Tab still moves on.
        if (plain && event.key === 'Tab') return
        event.preventDefault()
        event.stopPropagation()
        if (plain && event.key === 'Escape') return onCancel()
        const key = shortcutFromEvent(event.nativeEvent)
        if (!key) {
          // Just modifiers so far: shown while held.
          setHeld(
            (isMac
              ? [event.ctrlKey && '⌃', event.altKey && '⌥', event.shiftKey && '⇧', event.metaKey && '⌘']
              : [event.ctrlKey && 'Ctrl', event.metaKey && 'Win', event.altKey && 'Alt', event.shiftKey && 'Shift']
            )
              .filter(Boolean)
              .join(isMac ? '' : '+'),
          )
          return
        }
        clearTimeout(timer.current)
        if (first) return onRecorded(`${first} ${key}`)
        const chord = parseShortcut(key)
        // A key that types something may start a sequence: wait a moment for a second.
        if (chord && typesText(chord)) {
          setFirst(key)
          timer.current = setTimeout(() => onRecorded(key), SEQUENCE_MS)
        } else onRecorded(key)
      }}
      onKeyUp={(event) => !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && setHeld('')}
      className={cx(
        'inline-flex h-[26px] min-w-28 items-center justify-center rounded-[7px] bg-surface px-2 text-[12.5px] text-fg-muted shadow-control-focus outline-none',
        'animate-pulse motion-reduce:animate-none',
      )}
    >
      {first ? `${formatShortcut(first)} then…` : held || 'Press keys…'}
    </span>
  )
}

/** A few shortcuts inline, after a lead-in. */
function KeyList({ lead, keys }: { lead: string; keys: string[] }) {
  return (
    <>
      {lead}{' '}
      {[...new Set(keys.map((key) => normalizeShortcut(key) ?? key))].map((key, index, all) => (
        <span key={key}>
          <Kbd shortcut={key} className="align-middle" />
          {index < all.length - 1 && ' '}
        </span>
      ))}
    </>
  )
}
