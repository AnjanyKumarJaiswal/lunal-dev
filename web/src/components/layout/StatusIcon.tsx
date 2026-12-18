import Spinner from '@/components/ui/Spinner'
import type { TaskSummary } from '@/hooks/useTasks'

/** A thread's state as a mark: a spinner while it runs, a red dot when it failed, else a faint dot. */
export default function StatusIcon({ status }: { status: TaskSummary['status'] }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center">
      {status === 'RUNNING' ? (
        <Spinner className="size-3.5 text-info" label="Running" />
      ) : status === 'FAILED' ? (
        <span className="size-1.5 rounded-full bg-danger" role="img" aria-label="Failed" />
      ) : (
        <span className="size-1.5 rounded-full bg-fg-faint" aria-hidden />
      )}
    </span>
  )
}
