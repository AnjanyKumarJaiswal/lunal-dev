import { useQueryClient } from '@tanstack/react-query'
import Icon from '@/components/Icon'
import { usePicker, type PickerPage } from '@/components/Picker'
import { promptText } from '@/components/Sheet'
import { taskGitKey, useGitRun, useTaskGit, type GitOperation, type GitRepoState, type Task } from '@/hooks/useTasks'
import { apiErrorMessage } from '@/lib/api'
import { haptics, notify } from '@/lib/feedback'
import { useColors } from '@/lib/theme'

/**
 * The branch each repo in the sandbox is on. Picking another checks it out (one
 * only on GitHub comes down as a local branch that tracks it); "New branch…"
 * makes one from here. Several repos: a page for each.
 */
export function useBranchMenu(task: Task) {
  const c = useColors()
  const git = useTaskGit(task)
  const run = useGitRun(task.id)
  const queryClient = useQueryClient()
  const repos = git.data?.repos ?? []

  /** Shows the repo on `branch` at once; back to where it was if git refuses. */
  const switchTo = async (repo: GitRepoState, operation: GitOperation, branch: string) => {
    const key = taskGitKey(task.id)
    await queryClient.cancelQueries({ queryKey: key })
    const before = queryClient.getQueryData<{ repos: GitRepoState[] }>(key)
    queryClient.setQueryData<{ repos: GitRepoState[] }>(
      key,
      (data) =>
        data && {
          repos: data.repos.map((r) =>
            r.fullName === repo.fullName
              ? { ...r, branch, branches: r.branches.includes(branch) ? r.branches : [...r.branches, branch] }
              : r,
          ),
        },
    )
    try {
      await run.mutateAsync({ repo: repo.fullName, operation })
      haptics.success()
    } catch (error) {
      queryClient.setQueryData(key, before)
      haptics.error()
      notify(`Couldn't switch to ${branch}`, apiErrorMessage(error))
    }
  }

  const pages = repos.map((repo): PickerPage => {
    const local = new Set(repo.branches)
    const remote = [
      ...new Set(repo.remoteBranches.map((name) => name.replace(/^[^/]+\//, '')).filter((name) => name !== 'HEAD' && !local.has(name))),
    ]
    return {
      key: repo.fullName,
      label: repos.length > 1 ? repo.fullName.split('/')[1]! : 'Branch',
      value: repo.branch,
      mono: true,
      selected: repo.branch,
      choices: [
        ...repo.branches.map((name) => ({ id: name, label: name })),
        ...remote.map((name) => ({ id: name, label: name, hint: 'on GitHub' })),
      ],
      onPick: (ref) => void (ref !== repo.branch && switchTo(repo, { op: 'checkout', ref }, ref)),
      actions: [
        {
          label: 'New branch…',
          icon: <Icon ios="plus" md="add" size={18} color={c.fgMuted} />,
          onPress: () =>
            void promptText(`New branch, from ${repo.branch}`, '', 'Create').then((typed) => {
              const name = typed?.trim()
              if (name) return switchTo(repo, { op: 'createBranch', name }, name)
            }),
        },
      ],
    }
  })
  const open = usePicker({ title: 'Branches', pages })
  return { open, label: repos[0]?.branch, more: Math.max(0, repos.length - 1) }
}
