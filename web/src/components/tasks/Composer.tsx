import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { AgentCommand } from '@lunal/shared'
import { IconAdd, IconChevronUp, IconCode, IconFile, IconImage, IconStop } from '@/icons'
import { IconButton } from '@/components/ui/Button'
import Menu, { MenuItem, MenuSeparator } from '@/components/ui/Menu'
import { cx } from '@/components/ui/cx'
import { AttachmentTray, type AttachmentsState } from '@/components/tasks/Attachments'
import ComposerSuggest, { offeredCommands, PAGE, suggestionsFor, triggerAt, type Suggestion } from '@/components/tasks/ComposerSuggest'

/**
 * Prompt box. Enter sends, Shift+Enter adds a line. "/" at the start lists the
 * agent's commands, "@" anywhere the task's files. `footer` holds chips
 * inside the box, beside Send; `tray` holds them on the darker band under it.
 * With `attachments`, "+" adds pictures and files, and so do paste and drop.
 */
export default function Composer({
  value,
  onChange,
  onSubmit,
  placeholder,
  disabled,
  pending,
  onStop,
  stopping,
  footer,
  tray,
  commands,
  loadFiles,
  autoFocus,
  minRows = 1,
  attachments,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder: string
  disabled?: boolean
  pending?: boolean
  /** Given while the agent works: the send button is Stop while the box is empty (typed text is sent, to the queue). */
  onStop?: () => void
  stopping?: boolean
  footer?: React.ReactNode
  /** Settings on the band under the box: environment, agent, access… */
  tray?: React.ReactNode
  /** The agent's slash commands, for "/". */
  commands?: AgentCommand[]
  /** The task's file paths, for "@"; left out where there are no files yet. */
  loadFiles?: () => Promise<string[]>
  autoFocus?: boolean
  minRows?: number
  /** Files sent with the prompt: "+", paste and drop add them. */
  attachments?: AttachmentsState
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  // Grow with the content, up to a cap.
  useLayoutEffect(() => {
    const textarea = ref.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 320)}px`
  }, [value])

  const canSend = !disabled && !pending && value.trim() !== ''

  // The list for "/" and "@": what's typed at the caret, unless Escape put it away.
  const [caret, setCaret] = useState(0)
  const [active, setActive] = useState(0)
  const [dismissed, setDismissed] = useState<number | null>(null)
  const [files, setFiles] = useState<string[] | null>(null)
  const found = triggerAt(value, caret)
  const trigger = found && (found.kind === '/' || loadFiles) && found.start !== dismissed ? found : null
  // Each new "@" asks for the files again (the loader caches them for a while): the agent may have made some.
  const fileTrigger = trigger?.kind === '@' ? trigger.start : null
  useEffect(() => {
    if (fileTrigger === null || !loadFiles) return
    let live = true
    loadFiles()
      .then((paths) => live && setFiles(paths))
      .catch(() => live && setFiles((known) => known ?? []))
    return () => {
      live = false
    }
  }, [fileTrigger, loadFiles])
  // Only a page of matches at a time, found without blocking the typing: there can be 100,000 files.
  const offered = useMemo(() => offeredCommands(commands ?? []), [commands])
  const [limit, setLimit] = useState(PAGE)
  const query = useDeferredValue(trigger ? `${trigger.kind}${trigger.query}` : null)
  useEffect(() => setLimit(PAGE), [query])
  const { items, more } = useMemo(
    () => suggestionsFor(query === null ? null : { kind: query[0] as '/' | '@', query: query.slice(1), start: 0 }, offered, files, limit),
    [query, offered, files, limit],
  )
  const showMore = useCallback(() => setLimit((shown) => shown + PAGE), [])
  // Only when there's something to pick: nothing shows for an agent that hasn't listed its commands yet.
  const showList = trigger !== null && items.length > 0
  const current = Math.min(active, Math.max(items.length - 1, 0))

  // Says what / and @ do, once they do something.
  const offers = [commands?.length ? '/ for commands' : '', loadFiles ? '@ for files' : ''].filter(Boolean)
  const shownPlaceholder = !disabled && offers.length ? `${placeholder} Type ${offers.join(', ')}` : placeholder

  const syncCaret = () => setCaret(ref.current?.selectionStart ?? 0)

  /** Types "@" or "/" at the caret, opening its list ("/" only at the start). */
  const insertTrigger = (kind: '@' | '/') => {
    const textarea = ref.current
    const at = kind === '/' ? 0 : (textarea?.selectionStart ?? value.length)
    const before = value.slice(0, at)
    const space = kind === '@' && before && !/\s$/.test(before) ? ' ' : ''
    const next = kind === '/' ? `/${value ? ` ${value}` : ''}` : `${before}${space}@${value.slice(at)}`
    const caretAt = at + space.length + 1
    onChange(next)
    setDismissed(null)
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(caretAt, caretAt)
      setCaret(caretAt)
    })
  }

  const pickFiles = (input: HTMLInputElement) => {
    if (input.files?.length) attachments?.add([...input.files])
    input.value = ''
    ref.current?.focus()
  }
  const pick = (item: Suggestion) => {
    if (!trigger) return
    const end = trigger.start + 1 + trigger.query.length
    const next = value.slice(0, trigger.start) + item.insert + value.slice(end).replace(/^ /, '')
    const at = trigger.start + item.insert.length
    onChange(next)
    setActive(0)
    requestAnimationFrame(() => {
      ref.current?.focus()
      ref.current?.setSelectionRange(at, at)
      setCaret(at)
    })
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (canSend) onSubmit()
      }}
      className="relative rounded-[16px] bg-tray p-1"
      onDragOver={(event) => {
        if (!attachments || disabled || !event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={(event) => {
        if (!attachments || disabled) return
        const files = [...event.dataTransfer.files]
        setDragging(false)
        if (!files.length) return
        event.preventDefault()
        attachments.add(files)
        ref.current?.focus()
      }}
    >
      {showList && (
        <ComposerSuggest items={items} active={current} kind={trigger.kind} more={more} onMore={showMore} onPick={pick} onHover={setActive} />
      )}
      <div
        className={cx(
          'rounded-2xl bg-surface shadow-card transition-shadow duration-150 hover:shadow-card-hover focus-within:shadow-control-focus focus-within:hover:shadow-control-focus',
          dragging && 'shadow-control-focus',
        )}
      >
      {attachments && <AttachmentTray items={attachments.items} onRemove={attachments.remove} />}
      <textarea
        ref={ref}
        rows={minRows}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={shownPlaceholder}
        aria-label="Message"
        onChange={(event) => {
          onChange(event.target.value)
          setCaret(event.target.selectionStart)
          setActive(0)
          setDismissed(null)
        }}
        onSelect={syncCaret}
        onPaste={(event) => {
          if (!attachments) return
          const files = [...event.clipboardData.files]
          // Copied text that also comes as a picture (a spreadsheet's cells) pastes as text.
          if (!files.length || event.clipboardData.getData('text/plain')) return
          event.preventDefault()
          attachments.add(files)
        }}
        onBlur={() => setDismissed(trigger?.start ?? null)}
        onFocus={() => setDismissed(null)}
        onKeyDown={(event) => {
          if (showList && !event.nativeEvent.isComposing) {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              if (!items.length) return
              const down = event.key === 'ArrowDown'
              // Past the last row shown: the next page, when there is one.
              if (down && current === items.length - 1 && more) {
                showMore()
                setActive(current + 1)
              } else setActive((current + (down ? 1 : -1) + items.length) % items.length)
              return
            }
            if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && items[current]) {
              event.preventDefault()
              pick(items[current]!)
              return
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              setDismissed(trigger.start)
              return
            }
          }
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            if (canSend) onSubmit()
          }
        }}
        className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-6 outline-none placeholder:text-fg-faint focus-visible:outline-none disabled:opacity-55"
      />
      <div className="flex items-center gap-1 px-2 pb-2">
        {attachments && (
          <>
            <Menu
              side="top"
              align="start"
              width="w-56"
              trigger={(props) => (
                <IconButton {...props} label="Add photos, files and more" size="sm" disabled={disabled} className="btn-round shrink-0">
                  <IconAdd className="size-4" />
                </IconButton>
              )}
            >
              <MenuItem icon={<IconImage />} onSelect={() => photoInput.current?.click()}>
                Add photos
              </MenuItem>
              <MenuItem icon={<IconFile />} onSelect={() => fileInput.current?.click()}>
                Add files
              </MenuItem>
              {(!!loadFiles || !!commands?.length) && <MenuSeparator />}
              {loadFiles && (
                <MenuItem icon={<IconFile />} hint="@" onSelect={() => insertTrigger('@')}>
                  Mention a file
                </MenuItem>
              )}
              {!!commands?.length && (
                <MenuItem icon={<IconCode />} hint="/" onSelect={() => insertTrigger('/')}>
                  Run a command
                </MenuItem>
              )}
            </Menu>
            <input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={(event) => pickFiles(event.currentTarget)} />
            <input ref={fileInput} type="file" multiple hidden onChange={(event) => pickFiles(event.currentTarget)} />
          </>
        )}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5">{footer}</div>
        {onStop && !value.trim() ? (
          <IconButton
            type="button"
            label="Stop the agent"
            variant="primary"
            size="sm"
            loading={stopping}
            onClick={onStop}
            className="btn-round shrink-0"
          >
            <IconStop className="size-3.5" />
          </IconButton>
        ) : (
          <IconButton
            type="submit"
            label="Send (Enter)"
            variant="primary"
            size="sm"
            loading={pending}
            disabled={!canSend && !pending}
            className="btn-round shrink-0 disabled:opacity-30"
          >
            <IconChevronUp className="size-4 [&_*]:stroke-2" />
          </IconButton>
        )}
      </div>
      </div>
      {tray && <div className="flex min-w-0 flex-wrap items-center gap-0.5 px-1.5 pt-1.5 pb-1">{tray}</div>}
    </form>
  )
}
