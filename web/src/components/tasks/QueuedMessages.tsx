import { useState } from 'react'
import { IconClose, IconTaskList } from '@/icons'
import { IconButton } from '@/components/ui/Button'
import { cx } from '@/components/ui/cx'
import type { TaskMessage } from '@/hooks/useTasks'

const FOLD_MS = 460

/**
 * Prompts sent while the agent works, waiting their turn: one card above the
 * composer, a row each, in the order they'll go. A removed row folds away
 * before it leaves the list.
 */
export default function QueuedMessages({ messages, onRemove }: { messages: TaskMessage[]; onRemove: (id: string) => void }) {
  const [leaving, setLeaving] = useState<Set<string>>(new Set())
  if (!messages.length) return null

  // Folds away first (460ms), then goes from the list. A timer, not transitionend: with reduced motion there's no transition.
  const remove = (id: string) => {
    setLeaving((ids) => new Set(ids).add(id))
    setTimeout(() => gone(id), FOLD_MS)
  }
  const gone = (id: string) => {
    setLeaving((ids) => {
      const next = new Set(ids)
      next.delete(id)
      return next
    })
    onRemove(id)
  }

  const count = messages.length - leaving.size
  return (
    <section aria-label="Queued messages" className="mb-2 animate-fade-up rounded-2xl bg-surface shadow-card">
      <header className="flex items-center gap-2 px-3.5 pt-2.5 pb-1 text-[12.5px] leading-[18px]">
        <IconTaskList className="size-4 shrink-0 text-fg-faint" />
        <span className="font-medium text-fg-muted tabular-nums">{count} queued</span>
        <span className="truncate text-fg-faint">Sent in order when the agent finishes</span>
      </header>
      <ol className="px-1 pb-1">
        {messages.map((message, i) => {
          const isLeaving = leaving.has(message.id)
          return (
            <li
              key={message.id}
              className={cx(
                'grid transition-[grid-template-rows,opacity] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
                isLeaving ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div
                  className={cx(
                    'group flex animate-blur-in items-center gap-2.5 py-1.5 pr-1 pl-2.5',
                    // Hairlines between rows, inset to the text.
                    i > 0 && 'border-t border-border',
                  )}
                >
                  <span className="w-4 shrink-0 text-center text-[12px] text-fg-faint tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] leading-5 text-foreground" title={message.content}>
                    {message.content}
                  </span>
                  <IconButton
                    label="Remove from the queue"
                    size="xs"
                    // Not until the server has it.
                    disabled={message.id.startsWith('pending-') || isLeaving}
                    onClick={() => remove(message.id)}
                    className="opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                  >
                    <IconClose className="size-3.5" />
                  </IconButton>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
