import { useRef } from 'react'
import { IconAdd, IconClose } from '@/icons'
import AgentLogo from '@/components/agents/AgentLogo'
import { IconButton } from '@/components/ui/Button'
import { cx } from '@/components/ui/cx'
import Spinner from '@/components/ui/Spinner'
import type { TaskChat } from '@/hooks/useTasks'
import { useSelectedTabInView } from '@/hooks/useSelectedTabInView'

/** Its title (its first message's first line, then the agent's own title); a chat not yet used shows its agent's name. */
const chatLabel = (chat: TaskChat, agentName: string) => chat.title ?? agentName

/**
 * A task's chats as tabs: each its own conversation with the agent, sharing
 * the task's sandbox. The open one can be closed (if another remains and it
 * isn't running); + opens a new one.
 */
export default function ChatTabs({
  chats,
  activeId,
  agentOf,
  onSelect,
  onNew,
  onClose,
  creating,
  unsaved,
  disabled,
}: {
  chats: TaskChat[]
  activeId: string | undefined
  /** The agent a chat runs with: its id (for the logo) and name. */
  agentOf: (chat: TaskChat) => { id: string | undefined; name: string }
  onSelect: (chatId: string) => void
  onNew: () => void
  onClose: (chatId: string) => void
  creating: boolean
  /** A tab the server hasn't made yet: it can't close. */
  unsaved: (chatId: string) => boolean
  /** Archived tasks can't open chats. */
  disabled?: boolean
}) {
  const listRef = useRef<HTMLDivElement>(null)
  useSelectedTabInView(listRef, activeId)
  return (
    <div className="flex min-w-0 items-center gap-1">
      <div
        ref={listRef}
        role="tablist"
        aria-label="Chats"
        className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]"
      >
        {chats.map((chat) => {
          const active = chat.id === activeId
          const agent = agentOf(chat)
          const label = chatLabel(chat, agent.name)
          const closable = chats.length > 1 && chat.status !== 'RUNNING' && !unsaved(chat.id)
          return (
            <div
              key={chat.id}
              className={cx(
                'group relative flex h-8 shrink-0 items-center rounded-lg transition-colors duration-150',
                active ? 'bg-wash-strong text-foreground' : 'text-fg-muted hover:bg-wash hover:text-foreground',
              )}
            >
              <button
                type="button"
                role="tab"
                aria-selected={active}
                title={label}
                onClick={() => onSelect(chat.id)}
                className={cx(
                  'flex h-full items-center gap-2 rounded-lg pl-2.5 text-[13.5px] font-medium whitespace-nowrap',
                  closable ? 'pr-8' : 'pr-3',
                )}
              >
                {chat.status === 'RUNNING' ? (
                  <Spinner className="size-3.5 text-info" label="Running" />
                ) : (
                  <AgentLogo agent={agent.id} name={agent.name} className="size-3.5" />
                )}
                <span className="max-w-28 truncate md:max-w-40">{label}</span>
              </button>
              {closable && (
                <IconButton
                  label={`Close ${label}`}
                  size="xs"
                  onClick={() => onClose(chat.id)}
                  className={cx(
                    'absolute top-1/2 right-1 size-6! -translate-y-1/2 rounded-md! transition-opacity duration-150 hover:bg-danger-soft! hover:text-danger!',
                    active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                  )}
                >
                  <IconClose className="size-3.5" />
                </IconButton>
              )}
            </div>
          )
        })}
      </div>
      <IconButton label="New chat" size="sm" onClick={onNew} disabled={creating || disabled} className="shrink-0">
        <IconAdd />
      </IconButton>
    </div>
  )
}
