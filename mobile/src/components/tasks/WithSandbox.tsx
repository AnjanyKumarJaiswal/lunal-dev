import { Stack, useLocalSearchParams } from 'expo-router'
import type { ReactNode } from 'react'
import EmptyState from '@/components/EmptyState'
import LoadFailed from '@/components/LoadFailed'
import Loader from '@/components/Loader'
import { type Task, useTask } from '@/hooks/useTasks'

/** A screen of a task's sandbox: its task, once it's there and has one. */
export default function WithSandbox({ children }: { children: (task: Task) => ReactNode }) {
  const { id } = useLocalSearchParams<{ id: string }>()
  const task = useTask(id)
  if (!task.data) {
    if (task.isError)
      return (
        <LoadFailed title="Couldn't load this task" error={task.error} retrying={task.isFetching} onRetry={() => void task.refetch()} />
      )
    return <Loader />
  }
  if (!task.data.sandbox && !task.data.hasSnapshot)
    return <EmptyState ios="shippingbox" md="deployed_code" title="No sandbox yet" line="Send the task a message to start one." />
  return children(task.data)
}

/** The name in the bar, set from inside a screen. */
export const Title = ({ children, right }: { children: string; right?: () => ReactNode }) => (
  <Stack.Screen options={{ title: children, headerRight: right }} />
)

/** Its files can't be changed here while the agent works on them. */
export const isLocked = (task: Task) => task.status === 'RUNNING' || task.archived
