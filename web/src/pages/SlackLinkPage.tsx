import { FaSlack } from 'react-icons/fa'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { Loading } from '@/components/ui/Spinner'
import { useConfirmSlackLink, useSlackLinkPreview } from '@/hooks/useSlack'
import { apiErrorMessage } from '@/lib/apiError'
import { toast } from '@/lib/toast'

const SETTINGS_PATH = '/settings/integrations/slack'

/**
 * Confirmation page for `/lunal link`. Visiting or previewing this page is
 * strictly read-only — accounts are linked only after an explicit click.
 */
export default function SlackLinkPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token')?.trim() || null
  const preview = useSlackLinkPreview(token)
  const confirm = useConfirmSlackLink()

  const goBack = () => navigate(SETTINGS_PATH, { replace: true })

  const onConfirm = async () => {
    if (!token) return
    try {
      await confirm.mutateAsync(token)
      toast.success('Slack account linked')
      goBack()
    } catch (error) {
      toast.error("Couldn't link Slack account", { description: apiErrorMessage(error) })
    }
  }

  const data = preview.data
  const slackHandle = data?.slackDisplayName ?? (data?.slackUsername ? `@${data.slackUsername}` : data?.slackUserId)
  const blocked = Boolean(data?.alreadyLinkedToAnotherAccount || data?.viewerAlreadyLinkedInWorkspace)

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-[440px] rounded-[14px] bg-surface p-6 shadow-control">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-wash-strong">
            <FaSlack className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-fg">Link Slack account</h1>
            <p className="text-[12.5px] text-fg-subtle">
              Confirm this connection only if you ran <code className="font-mono">/lunal link</code> in Slack.
            </p>
          </div>
        </div>

        {!token ? (
          <div className="space-y-4">
            <p className="text-[13px] text-fg-subtle">
              This link is missing a verification token. Run <code className="font-mono">/lunal link</code> in Slack to get a new one.
            </p>
            <Button onClick={goBack}>Go to Slack settings</Button>
          </div>
        ) : preview.isLoading ? (
          <Loading className="py-8" />
        ) : preview.isError || !data ? (
          <div className="space-y-4">
            <p className="text-[13px] text-fg-subtle">
              {apiErrorMessage(preview.error, 'This Slack link is invalid, expired, or has already been used.')}
            </p>
            <Button onClick={goBack}>Go to Slack settings</Button>
          </div>
        ) : (
          <div className="space-y-5">
            <dl className="space-y-3 rounded-[10px] bg-wash px-4 py-3 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-fg-subtle">Workspace</dt>
                <dd className="truncate font-medium text-fg">{data.teamName ?? data.slackTeamId}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-fg-subtle">Slack account</dt>
                <dd className="truncate font-medium text-fg">{slackHandle}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-fg-subtle">Slack user ID</dt>
                <dd className="font-mono text-[12px] text-fg-subtle">{data.slackUserId}</dd>
              </div>
            </dl>

            {data.alreadyLinkedToAnotherAccount && (
              <div className="flex items-start gap-2 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[12.5px] text-danger">
                <span>This Slack account is already linked to another Lunal account.</span>
              </div>
            )}

            {data.viewerAlreadyLinkedInWorkspace && (
              <div className="flex items-start gap-2 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[12.5px] text-danger">
                <span>
                  Your Lunal account is already linked to a different Slack user in this workspace. Unlink it in settings first.
                </span>
              </div>
            )}

            {data.alreadyLinkedToSelf && !blocked && (
              <div>
                <Badge tone="success">Already linked to your account</Badge>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={goBack} disabled={confirm.isPending}>
                Cancel
              </Button>
              <Button onClick={onConfirm} disabled={blocked || confirm.isPending}>
                {confirm.isPending ? 'Linking...' : data.alreadyLinkedToSelf ? 'Refresh link' : 'Confirm link'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
