import Spinner from '@/components/ui/Spinner'
import type { TaskSummary } from '@/hooks/useTasks'

/** A thread's state as a mark: an amber pulse when it waits on you, a spinner while it runs, a red dot when it failed, else a faint dot. */
export default function StatusIcon({ status, needsYou = false }: { status: TaskSummary['status']; needsYou?: boolean }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center">
      {status === 'RUNNING' && needsYou ? (
        <span className="size-2 animate-pulse rounded-full bg-warning" role="img" aria-label="Needs you" />
      ) : status === 'RUNNING' ? (
        <Spinner className="size-3.5 text-info" label="Running" />
      ) : status === 'FAILED' ? (
        <span className="size-1.5 rounded-full bg-danger" role="img" aria-label="Failed" />
      ) : (
        <span className="size-1.5 rounded-full bg-fg-faint" aria-hidden />
      )}
    </span>
  )
}
