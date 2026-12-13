import { useState } from 'react'
import { IconBug, IconChat } from '@/icons'
import Button, { IconButton } from '@/components/ui/Button'
import { fieldClass } from '@/components/ui/classes'
import Dialog from '@/components/ui/Dialog'
import Menu, { MenuItem } from '@/components/ui/Menu'
import { useSendFeedback, type FeedbackKind } from '@/hooks/useFeedback'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

const COPY: Record<FeedbackKind, { title: string; description: string; placeholder: string; sent: string }> = {
  FEEDBACK: {
    title: 'Send feedback',
    description: 'What’s working, what isn’t, what you’d like to see.',
    placeholder: 'Your thoughts…',
    sent: 'Thanks for the feedback',
  },
  BUG: {
    title: 'Report a bug',
    description: 'What happened, and what you expected instead. Steps to repeat it help most.',
    placeholder: 'What went wrong…',
    sent: 'Bug reported. Thanks!',
  },
}

/** The sidebar's Feedback button: send feedback or report a bug. */
export default function FeedbackMenu() {
  const [kind, setKind] = useState<FeedbackKind | null>(null)
  const [message, setMessage] = useState('')
  const send = useSendFeedback()
  const copy = kind ? COPY[kind] : null

  const close = () => {
    if (send.isPending) return
    setKind(null)
    setMessage('')
  }

  const submit = () => {
    if (!kind || !message.trim() || send.isPending) return
    send.mutate(
      { kind, message: message.trim() },
      {
        onSuccess: () => {
          toast.success(COPY[kind].sent)
          setKind(null)
          setMessage('')
        },
        onError: (error) => toast.error('Couldn’t send it', { description: apiErrorMessage(error) }),
      },
    )
  }

  return (
    <>
      <Menu
        side="top"
        align="end"
        width="w-48"
        trigger={(props) => (
          <IconButton label="Feedback" {...props}>
            <IconChat />
          </IconButton>
        )}
      >
        <MenuItem icon={<IconChat />} onSelect={() => setKind('FEEDBACK')}>
          Send feedback
        </MenuItem>
        <MenuItem icon={<IconBug />} onSelect={() => setKind('BUG')}>
          Report a bug
        </MenuItem>
      </Menu>

      <Dialog
        open={kind !== null}
        onClose={close}
        width="md"
        title={copy?.title ?? ''}
        description={copy?.description}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={close} disabled={send.isPending}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={submit} loading={send.isPending} disabled={!message.trim()}>
              Send
            </Button>
          </>
        }
      >
        <textarea
          autoFocus
          value={message}
          maxLength={5000}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              submit()
            }
          }}
          rows={6}
          placeholder={copy?.placeholder}
          aria-label={copy?.title}
          className={fieldClass('md', 'h-auto min-h-32 resize-y py-2.5 leading-5')}
        />
        <p className="mt-2 px-0.5 text-[12px] text-fg-subtle">⌘Enter to send</p>
      </Dialog>
    </>
  )
}
