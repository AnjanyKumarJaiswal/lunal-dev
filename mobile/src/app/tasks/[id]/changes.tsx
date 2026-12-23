import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { type ReactNode, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import { Row, Section, Tile } from '@/components/Card'
import EmptyState from '@/components/EmptyState'
import { GitHubIcon } from '@/components/BrandIcons'
import HideKeyboard from '@/components/HideKeyboard'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import LoadFailed from '@/components/LoadFailed'
import { SkeletonRows } from '@/components/Motion'
import Page from '@/components/Page'
import { type Choice, type PickerPage, usePicker } from '@/components/Picker'
import { promptText, showActions } from '@/components/Sheet'
import WithSandbox, { isLocked } from '@/components/tasks/WithSandbox'
import { Text, TextInput } from '@/components/Text'
import { useBranchMenu } from '@/hooks/useBranchMenu'
import { useRefresh } from '@/hooks/useRefresh'
import {
  type GitCommit,
  type GitOperation,
  type GitRepoState,
  type Task,
  useGitDiscard,
  useGitRun,
  useGitStage,
  useOpenTaskPullRequest,
  useTaskChanges,
  useTaskGit,
} from '@/hooks/useTasks'
import { apiErrorMessage } from '@/lib/api'
import { confirmDestructive, haptics, notify } from '@/lib/feedback'
import { changeStyle } from '@/lib/gitStatus'
import { type Colors, monoFont, noFocusRing, useColors } from '@/lib/theme'
import { shortAge } from '@/lib/time'

/** Changes: per repo, where its branch stands, a commit to write, the changed files, then its recent commits. */
export default function ChangesScreen() {
  return <WithSandbox>{(task) => <Changes task={task} />}</WithSandbox>
}

function Changes({ task }: { task: Task }) {
  const { changes, root } = useTaskChanges(task)
  const git = useTaskGit(task)
  const refresh = useRefresh(root.refetch, git.refetch)
  const repos = git.data?.repos ?? []
  const pulls = usePullRequestRows(task, repos, changes.size > 0)
  const failed = (!root.data && root.error) || (!git.data && git.error)

  // Nothing is read until the repo is in the sandbox.
  if (!task.sandbox?.workPath) return <EmptyState ios="arrow.triangle.branch" md="account_tree" title="Nothing to show yet" line="The changes are here once the sandbox is up and has the repository." />
  if (failed) return <LoadFailed title="Couldn't read the changes" error={failed} retrying={root.isFetching || git.isFetching} onRetry={() => void Promise.all([root.refetch(), git.refetch()])} />
  if (!root.data || !git.data) {
    return (
      <Page>
        <SkeletonRows />
      </Page>
    )
  }
  if (!repos.length) return <EmptyState ios="arrow.triangle.branch" md="account_tree" title="No repository here" line="The sandbox hasn't cloned one yet." />
  return (
    <Page refreshControl={refresh}>
      {repos.map((repo) => (
        <Repo key={repo.fullName} task={task} repo={repo} several={repos.length > 1} changes={changes} pulls={repos.length > 1 ? [] : pulls} />
      ))}
      {repos.length > 1 && pulls.length > 0 && <Section title="Pull requests">{pulls.map((row, i) => row(i === 0))}</Section>}
      {repos.map((repo) => (
        <Commits key={repo.fullName} repo={repo} several={repos.length > 1} />
      ))}
    </Page>
  )
}

type Changed = { path: string; code: string }
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** Where the branch stands against GitHub, in words. */
const standing = (repo: GitRepoState) => {
  if (!repo.upstream) return 'Not on GitHub yet'
  return [repo.behind > 0 && `${repo.behind} to pull`, repo.ahead > 0 && `${repo.ahead} to push`].filter(Boolean).join(' · ') || 'Up to date with GitHub'
}

/** A row's icon tile, or a spinner while what it does runs. */
function RowIcon({ busy, ...icon }: { busy?: boolean; ios: Parameters<typeof Icon>[0]['ios']; md: Parameters<typeof Icon>[0]['md'] }) {
  const c = useColors()
  return <Tile>{busy ? <ActivityIndicator size="small" color={c.fgSubtle} /> : <Icon {...icon} size={16} color={c.fgMuted} />}</Tile>
}

type PullRow = (first: boolean) => ReactNode

function Repo({ task, repo, several, changes, pulls }: { task: Task; repo: GitRepoState; several: boolean; changes: Map<string, string>; pulls: PullRow[] }) {
  const c = useColors()
  const [message, setMessage] = useState('')
  const run = useGitRun(task.id)
  const stage = useGitStage(task.id)
  const discard = useGitDiscard(task.id)
  const busy = run.isPending
  const locked = isLocked(task)
  const branches = useBranchMenu(task)
  /** What's running now, to spin where it was pressed. */
  const running = busy ? run.variables?.operation : undefined
  const syncing = running?.op === 'sync' || running?.op === 'push'

  // Porcelain "XY": X is what's staged, Y what isn't; "??" is a new file.
  const { staged, unstaged } = useMemo(() => {
    const staged: Changed[] = []
    const unstaged: Changed[] = []
    for (const [path, status] of changes) {
      if (repo.folder && !path.startsWith(`${repo.folder}/`)) continue
      if (status === '??') unstaged.push({ path, code: '??' })
      else {
        if (status[0] && status[0] !== ' ') staged.push({ path, code: status[0] })
        if (status[1] && status[1] !== ' ') unstaged.push({ path, code: status[1] })
      }
    }
    const byPath = (a: Changed, b: Changed) => a.path.localeCompare(b.path)
    return { staged: staged.sort(byPath), unstaged: unstaged.sort(byPath) }
  }, [changes, repo.folder])

  const failed = (what: string) => (error: unknown) => {
    haptics.error()
    notify(what, apiErrorMessage(error))
  }
  /** Runs a git operation; the error's text when it fails, null when it worked. */
  const exec = async (operation: GitOperation, name: string, quiet = false): Promise<string | null> => {
    try {
      await run.mutateAsync({ repo: repo.fullName, operation })
      haptics.success()
      return null
    } catch (error) {
      const text = apiErrorMessage(error)
      if (!quiet) failed(`${name} failed`)(error)
      return text
    }
  }

  const commit = async (then: 'none' | 'push' | 'sync' = 'none', amend = false) => {
    if (!amend && !message.trim()) return notify('Write a commit message first')
    const name = amend ? 'Amend' : then === 'push' ? 'Commit and push' : then === 'sync' ? 'Commit and sync' : 'Commit'
    if ((await exec({ op: 'commit', message, amend, then }, name)) === null) setMessage('')
  }
  const drop = async (files: Changed[]) => {
    const fresh = files.filter((file) => file.code === '??').length
    const one = files.length === 1 ? files[0]!.path : null
    const title = one ? (fresh ? `Delete ${one}?` : `Discard the changes in ${one}?`) : `Discard the changes in ${plural(files.length, 'file')}?`
    const line = fresh ? (one ? "It's a new file, so this can't be undone." : `${plural(fresh, 'new file')} will be deleted. This can't be undone.`) : "This can't be undone."
    if (!(await confirmDestructive(title, line, one && fresh ? 'Delete' : 'Discard'))) return
    discard.mutate({ repo: repo.fullName, paths: files.map((file) => file.path) }, { onError: failed("Couldn't discard") })
  }
  const setStaged = (files: Changed[], on: boolean) =>
    // Core takes 1000 paths at most.
    files.length > 1000 ? void exec({ op: on ? 'stageAll' : 'unstageAll' }, on ? 'Stage all' : 'Unstage all') : stage.mutate({ repo: repo.fullName, paths: files.map((file) => file.path), stage: on }, { onError: failed(on ? "Couldn't stage" : "Couldn't unstage") })

  const menu = useGitMenu({ repo, busy, staged: staged.length, unstaged: unstaged.length, exec, commit })
  const moves = repo.ahead > 0 || repo.behind > 0 || !repo.upstream
  const dirty = staged.length + unstaged.length > 0

  const total = new Set([...staged, ...unstaged].map((file) => file.path)).size
  const empty = !message.trim()

  return (
    <View style={styles.repo}>
      <Section title={several ? repo.fullName : undefined} footer={locked ? (task.archived ? 'This task is archived.' : 'The agent is working: changes can be committed once it stops.') : undefined}>
        <Row
          first
          mono
          tile={<RowIcon ios="arrow.triangle.branch" md="account_tree" />}
          title={repo.branch}
          line={standing(repo)}
          onPress={locked ? undefined : () => branches.open(repo.fullName)}
          chevron={false}
          action={locked ? undefined : <IconButton label={`Git actions for ${repo.fullName}`} ios="ellipsis" md="more_horiz" loading={busy && !syncing && running?.op !== 'commit'} onPress={() => menu()} />}
        />
        {!locked && moves && (
          <Row
            tile={<RowIcon ios={repo.upstream ? 'arrow.triangle.2.circlepath' : 'arrow.up'} md={repo.upstream ? 'sync' : 'arrow_upward'} busy={syncing} />}
            title={repo.upstream ? 'Sync with GitHub' : 'Publish branch'}
            chevron={false}
            onPress={() => {
              if (!busy) void (repo.upstream ? exec({ op: 'sync' }, 'Sync') : exec({ op: 'push' }, 'Publish'))
            }}
          />
        )}
        {pulls.map((row) => row(false))}
      </Section>

      {repo.inProgress && !locked && (
        <View style={[styles.progress, { backgroundColor: c.warningSoft }]}>
          <Text style={[styles.note, styles.fill, { color: c.warning }]}>{repo.inProgress === 'rebase' ? 'Rebase' : 'Merge'} in progress: fix the conflicts, stage them, then commit.</Text>
          <Button small variant="secondary" label="Abort" onPress={() => void exec({ op: 'abort' }, 'Abort')} />
        </View>
      )}

      {!locked && dirty && (
        <View style={[styles.commitBox, { backgroundColor: c.surface, borderColor: c.border }]}>
          <TextInput
            accessibilityLabel="Commit message"
            value={message}
            onChangeText={setMessage}
            placeholder="Commit message"
            placeholderTextColor={c.fgFaint}
            multiline
            autoCapitalize="sentences"
            style={[styles.message, { color: c.foreground }]}
          />
          <View style={styles.commitFoot}>
            <Text numberOfLines={1} style={[styles.what, { color: c.fgSubtle }]}>
              {staged.length ? `${staged.length} staged` : total === 1 ? '1 file' : `All ${total} files`}
            </Text>
            <HideKeyboard />
            <Button small label="Commit" variant="soft" loading={running?.op === 'commit' && running.then === 'none'} disabled={empty || busy} onPress={() => void commit()} />
            <Button small label="Commit & push" loading={running?.op === 'commit' && running.then !== 'none'} disabled={empty || busy} onPress={() => void commit('push')} />
          </View>
        </View>
      )}

      {!dirty && (
        <View style={styles.clean}>
          <Icon ios="checkmark.circle" md="check_circle" size={28} color={c.fgFaint} />
          <Text style={[styles.note, { color: c.fgMuted }]}>No changes to commit</Text>
        </View>
      )}
      <Files
        title="Staged"
        side="staged"
        files={staged}
        folder={repo.folder}
        locked={locked}
        taskId={task.id}
        all={{ label: 'Unstage all', run: () => setStaged(staged, false) }}
        onToggle={(file) => void setStaged([file], false)}
      />
      <Files
        title="Changes"
        side="working"
        files={unstaged}
        folder={repo.folder}
        locked={locked}
        taskId={task.id}
        all={{ label: 'Stage all', run: () => setStaged(unstaged, true) }}
        onToggle={(file) => void setStaged([file], true)}
        onDiscard={(file) => void drop([file])}
      />
    </View>
  )
}

const PAGE = 60
const SOFT = { success: 'successSoft', danger: 'dangerSoft', info: 'infoSoft', warning: 'warningSoft' } as const satisfies Record<string, keyof Colors>

/** Changed files: a tap shows what changed, the + or − stages it, a long press has the rest. */
function Files({
  title,
  side,
  files,
  folder,
  locked,
  taskId,
  all,
  onToggle,
  onDiscard,
}: {
  title: string
  side: 'staged' | 'working'
  files: Changed[]
  folder: string
  locked: boolean
  taskId: string
  all: { label: string; run: () => void }
  onToggle: (file: Changed) => void
  onDiscard?: (file: Changed) => void
}) {
  const c = useColors()
  const [shown, setShown] = useState(PAGE)
  if (!files.length) return null
  const openFile = (path: string) => router.push({ pathname: '/tasks/[id]/file', params: { id: taskId, path } })
  const options = (file: Changed) => {
    haptics.press()
    showActions(file.path, [
      ...(file.code === 'D' ? [] : [{ label: 'Open file', icon: <Icon ios="doc" md="description" color={c.fgMuted} />, onPress: () => openFile(file.path) }]),
      ...(locked ? [] : [{ label: side === 'staged' ? 'Unstage' : 'Stage', icon: <Icon ios={side === 'staged' ? 'minus' : 'plus'} md={side === 'staged' ? 'remove' : 'add'} color={c.fgMuted} />, onPress: () => onToggle(file) }]),
      ...(locked || !onDiscard ? [] : [{ label: file.code === '??' ? 'Delete' : 'Discard changes', icon: <Icon ios="arrow.uturn.backward" md="undo" color={c.danger} />, destructive: true, separated: true, onPress: () => onDiscard(file) }]),
    ])
  }
  return (
    <Section
      title={`${title} · ${files.length}`}
      action={
        locked ? undefined : (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={all.run} style={({ pressed }) => pressed && { opacity: 0.6 }}>
            <Text style={[styles.all, { color: c.foreground }]}>{all.label}</Text>
          </Pressable>
        )
      }
    >
      {files.slice(0, shown).map((file, i) => {
        const style = changeStyle(file.code)
        const inside = folder ? file.path.slice(folder.length + 1) : file.path
        const slash = inside.lastIndexOf('/')
        return (
          <View key={file.path} style={[styles.file, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${inside}, ${style.title}`}
              onPress={() => router.push({ pathname: '/tasks/[id]/diff', params: { id: taskId, path: file.path, side } })}
              onLongPress={() => options(file)}
              style={({ pressed }) => [styles.fileOpen, pressed && { backgroundColor: c.wash }]}
            >
              <View style={[styles.letter, { backgroundColor: c[SOFT[style.color]] }]}>
                <Text style={[styles.letterText, { color: c[style.color] }]}>{style.label}</Text>
              </View>
              <View style={styles.fill}>
                <Text numberOfLines={1} style={[styles.fileName, { color: c.foreground }, style.label === 'D' && styles.gone]}>
                  {inside.slice(slash + 1)}
                </Text>
                {slash > 0 && (
                  <Text numberOfLines={1} ellipsizeMode="head" style={[styles.folder, { color: c.fgSubtle }]}>
                    {inside.slice(0, slash)}
                  </Text>
                )}
              </View>
            </Pressable>
            {!locked && (
              <IconButton
                label={`${side === 'staged' ? 'Unstage' : 'Stage'} ${inside}`}
                ios={side === 'staged' ? 'minus' : 'plus'}
                md={side === 'staged' ? 'remove' : 'add'}
                size={15}
                onPress={() => onToggle(file)}
              />
            )}
          </View>
        )
      })}
      {files.length > shown && (
        <Pressable accessibilityRole="button" onPress={() => setShown((count) => count + PAGE * 3)} style={({ pressed }) => [styles.more, { borderTopColor: c.border }, pressed && { backgroundColor: c.wash }]}>
          <Text style={[styles.note, { color: c.fgMuted }]}>Show {Math.min(files.length - shown, PAGE * 3)} more</Text>
        </Pressable>
      )}
    </Section>
  )
}

/** Everything else git does, as web's "…" menu: a sheet with a page per subject. */
function useGitMenu({
  repo,
  busy,
  staged,
  unstaged,
  exec,
  commit,
}: {
  repo: GitRepoState
  busy: boolean
  staged: number
  unstaged: number
  exec: (operation: GitOperation, name: string, quiet?: boolean) => Promise<string | null>
  commit: (then?: 'none' | 'push' | 'sync', amend?: boolean) => Promise<void>
}) {
  const refs = (skipCurrent: boolean, tags: boolean): Choice[] => [
    ...repo.branches.filter((name) => !skipCurrent || name !== repo.branch).map((name) => ({ id: name, label: name, hint: name === repo.branch ? 'current' : undefined })),
    ...repo.remoteBranches.map((name) => ({ id: name, label: name, hint: 'remote' })),
    ...(tags ? repo.tags.map((name) => ({ id: name, label: name, hint: 'tag' })) : []),
  ]
  /** A page that's a list to pick from, reached from another: chosen, it runs. */
  const [asking, setAsking] = useState<{ label: string; choices: Choice[]; mono?: boolean; run: (id: string) => void } | null>(null)
  const pick = usePicker({
    title: asking?.label ?? '',
    pages: [{ key: 'pick', label: asking?.label ?? '', mono: asking?.mono, choices: asking?.choices ?? [], onPick: (id) => () => asking?.run(id) }],
  })
  const ask = (label: string, choices: Choice[], run: (id: string) => void, mono = true) => {
    setAsking({ label, choices, run, mono })
    // Its menu is made with the next render.
    setTimeout(pick, 0)
  }
  const name = async (title: string, value = '', action = 'Create') => (await promptText(title, value, action))?.trim() || null

  const branchFrom = async (from?: string) => {
    const made = await name(from ? `New branch, from ${from}` : `New branch, from ${repo.branch}`)
    if (made) await exec({ op: 'createBranch', name: made, from }, 'Create branch')
  }
  const deleteBranch = async (branch: string) => {
    const error = await exec({ op: 'deleteBranch', name: branch }, 'Delete branch', true)
    if (error === null) return
    if (!/not fully merged/i.test(error)) return notify("Couldn't delete the branch", error)
    if (await confirmDestructive(`“${branch}” isn't fully merged`, 'Its commits that aren’t on another branch are lost.', 'Delete anyway')) await exec({ op: 'deleteBranch', name: branch, force: true }, 'Delete branch')
  }
  const stash = async (mode: 'tracked' | 'untracked' | 'staged') => {
    const message = await promptText('Stash message (optional)', '', 'Stash')
    if (message !== null) await exec({ op: 'stash', message, untracked: mode === 'untracked', staged: mode === 'staged' }, 'Stash')
  }
  const stashes = repo.stashes.map((text, i) => ({ id: String(i), label: text, hint: `stash@{${i}}` }))
  const confirmThen = async (title: string, line: string, action: string, run: () => Promise<unknown>) => {
    if (await confirmDestructive(title, line, action)) await run()
  }

  type Item = Omit<Choice, 'id'> & { run: () => unknown }
  const page = (key: string, label: string, items: Item[]): PickerPage => ({
    key,
    label,
    disabled: busy,
    choices: items.map(({ run: _run, ...choice }, i) => ({ id: String(i), ...choice })),
    onPick: (id) => () => void items[Number(id)]?.run(),
  })
  return usePicker({
    title: 'Git',
    pages: [
      page('sync', 'Pull and push', [
        { label: 'Sync', disabled: !repo.upstream, run: () => exec({ op: 'sync' }, 'Sync') },
        { label: 'Pull', disabled: !repo.upstream, run: () => exec({ op: 'pull' }, 'Pull') },
        { label: 'Pull (rebase)', disabled: !repo.upstream, run: () => exec({ op: 'pull', rebase: true }, 'Pull') },
        { label: repo.upstream ? 'Push' : 'Publish branch', run: () => exec({ op: 'push' }, 'Push') },
        {
          label: 'Force push',
          run: () => confirmThen(`Force push “${repo.branch}”?`, "Commits on GitHub that aren't here will be lost.", 'Force push', () => exec({ op: 'push', force: true }, 'Force push')),
        },
        { label: 'Fetch', run: () => exec({ op: 'fetch' }, 'Fetch') },
      ]),
      page('commit', 'Commit', [
        { label: 'Commit and sync', disabled: !repo.upstream || !(staged + unstaged), run: () => commit('sync') },
        { label: 'Amend the last commit', disabled: !repo.commits.length, run: () => commit('none', true) },
        { label: 'Undo the last commit', disabled: !repo.commits.length, detail: 'Its changes stay', run: () => exec({ op: 'undoCommit' }, 'Undo commit') },
        {
          label: 'Discard all changes',
          disabled: !unstaged,
          run: () => confirmThen(`Discard every unstaged change in ${repo.fullName}?`, "New files are deleted too. This can't be undone.", 'Discard all', () => exec({ op: 'discardAll' }, 'Discard all')),
        },
      ]),
      page('branch', 'Branch', [
        { label: 'Switch to…', run: () => ask('Switch to', refs(true, true), (ref) => void exec({ op: 'checkout', ref }, 'Checkout')) },
        { label: 'New branch…', run: () => branchFrom() },
        { label: 'New branch from…', run: () => ask('Start from', refs(false, true), (ref) => void branchFrom(ref)) },
        { label: 'Merge…', run: () => ask('Merge from', refs(true, false), (ref) => void exec({ op: 'merge', ref }, 'Merge')) },
        { label: 'Rebase onto…', run: () => ask(`Rebase “${repo.branch}” onto`, refs(true, false), (ref) => void exec({ op: 'rebase', ref }, 'Rebase')) },
        {
          label: 'Rename…',
          run: async () => {
            const next = await name('Rename branch', repo.branch, 'Rename')
            if (next && next !== repo.branch) await exec({ op: 'renameBranch', name: next }, 'Rename branch')
          },
        },
        {
          label: 'Delete…',
          disabled: repo.branches.length < 2,
          run: () => ask('Delete branch', repo.branches.filter((branch) => branch !== repo.branch).map((branch) => ({ id: branch, label: branch })), (branch) => void confirmThen(`Delete “${branch}”?`, 'Only here: the branch on GitHub stays.', 'Delete', () => deleteBranch(branch))),
        },
      ]),
      page('stash', 'Stash', [
        { label: 'Stash changes', disabled: !(staged + unstaged), run: () => stash('tracked') },
        { label: 'Stash, new files too', disabled: !(staged + unstaged), run: () => stash('untracked') },
        { label: 'Stash staged', disabled: !staged, run: () => stash('staged') },
        { label: 'Apply…', disabled: !stashes.length, run: () => ask('Apply a stash', stashes, (id) => void exec({ op: 'stashApply', index: Number(id) }, 'Apply stash'), false) },
        { label: 'Pop…', disabled: !stashes.length, detail: 'Applies it, then drops it', run: () => ask('Pop a stash', stashes, (id) => void exec({ op: 'stashApply', index: Number(id), pop: true }, 'Pop stash'), false) },
        {
          label: 'Drop…',
          disabled: !stashes.length,
          run: () => ask('Drop a stash', stashes, (id) => void confirmThen('Drop this stash?', "It can't be recovered.", 'Drop', () => exec({ op: 'stashDrop', index: Number(id) }, 'Drop stash')), false),
        },
        {
          label: 'Drop all',
          disabled: !stashes.length,
          run: () => confirmThen(`Drop all ${stashes.length} stash${stashes.length === 1 ? '' : 'es'}?`, "They can't be recovered.", 'Drop all', () => exec({ op: 'stashClear' }, 'Drop stashes')),
        },
      ]),
      page('tags', 'Tags and remotes', [
        {
          label: 'New tag…',
          run: async () => {
            const tag = await name('Tag name')
            if (tag) await exec({ op: 'createTag', name: tag }, 'Create tag')
          },
        },
        { label: 'Push tags', disabled: !repo.tags.length, run: () => exec({ op: 'pushTags' }, 'Push tags') },
        { label: 'Delete tag…', disabled: !repo.tags.length, run: () => ask('Delete tag', repo.tags.map((tag) => ({ id: tag, label: tag })), (tag) => void exec({ op: 'deleteTag', name: tag }, 'Delete tag')) },
        {
          label: 'Add remote…',
          run: async () => {
            const remote = await name('Remote name', '', 'Next')
            const url = remote && (await name(`URL for “${remote}”`, '', 'Add'))
            if (remote && url) await exec({ op: 'addRemote', name: remote, url }, 'Add remote')
          },
        },
        {
          label: 'Remove remote…',
          disabled: !repo.remotes.length,
          run: () => ask('Remove remote', repo.remotes.map((remote) => ({ id: remote, label: remote })), (remote) => void confirmThen(`Remove the remote “${remote}”?`, 'The repository there stays.', 'Remove', () => exec({ op: 'removeRemote', name: remote }, 'Remove remote'))),
        },
      ]),
    ],
  })
}

/** The pull request with the work so far: one to look at, and to open or update. */
function usePullRequestRows(task: Task, repos: GitRepoState[], changed: boolean): PullRow[] {
  const c = useColors()
  const open = useOpenTaskPullRequest(task.id)
  const links = (task.sandbox?.repos ?? []).filter((repo) => repo.pullRequestUrl)
  const ahead = repos.some((repo) => repo.ahead > 0 || !repo.upstream)
  const ownBranch = task.sandbox?.repos.some((repo) => repo.branch !== repo.baseBranch)
  const canOpen = !isLocked(task) && ownBranch && (changed || ahead || !links.length)
  const start = () =>
    open.mutate(undefined, {
      onSuccess: (pull) => {
        haptics.success()
        if (pull.created) void WebBrowser.openBrowserAsync(pull.url)
      },
      onError: (error) => {
        haptics.error()
        notify("Couldn't open a pull request", apiErrorMessage(error))
      },
    })
  return [
    ...links.map((repo): PullRow => (first) => (
      <Row
        key={repo.fullName}
        first={first}
        tile={
          <Tile>
            <GitHubIcon size={16} color={c.fgMuted} />
          </Tile>
        }
        title="View pull request"
        line={links.length > 1 ? repo.fullName : undefined}
        onPress={() => void WebBrowser.openBrowserAsync(repo.pullRequestUrl!)}
      />
    )),
    ...(canOpen
      ? [
          (first: boolean) => (
            <Row
              key="open"
              first={first}
              tile={<RowIcon ios="arrow.triangle.pull" md="merge" busy={open.isPending} />}
              title={links.length ? 'Update pull request' : 'Open pull request'}
              chevron={false}
              line={open.isPending ? 'Committing and pushing the work…' : changed ? 'Commits and pushes everything first' : undefined}
              onPress={() => {
                if (!open.isPending) start()
              }}
            />
          ),
        ]
      : []),
  ]
}

/** Recent commits, newest first: those not pushed yet are marked. */
function Commits({ repo, several }: { repo: GitRepoState; several: boolean }) {
  const [shown, setShown] = useState(8)
  const c = useColors()
  if (!repo.commits.length) return null
  return (
    <Section title={several ? `Commits · ${repo.fullName.split('/')[1]}` : 'Commits'}>
      {repo.commits.slice(0, shown).map((commit, i) => (
        <Commit key={commit.hash} commit={commit} branch={repo.branch} pushed={i >= repo.ahead} first={i === 0} />
      ))}
      {repo.commits.length > shown && (
        <Pressable accessibilityRole="button" onPress={() => setShown(repo.commits.length)} style={({ pressed }) => [styles.more, { borderTopColor: c.border }, pressed && { backgroundColor: c.wash }]}>
          <Text style={[styles.note, { color: c.fgMuted }]}>Show {repo.commits.length - shown} more</Text>
        </Pressable>
      )}
    </Section>
  )
}

function Commit({ commit, branch, pushed, first }: { commit: GitCommit; branch: string; pushed: boolean; first: boolean }) {
  const c = useColors()
  // The branch it's on is at the top of the page already.
  const refs = commit.refs.map((ref) => ref.replace(/^HEAD -> /, '').replace(/^tag: /, '')).filter((ref) => ref !== 'HEAD' && ref !== branch && !ref.endsWith('/HEAD'))
  return (
    <View style={[styles.commit, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
      <View style={[styles.dot, pushed ? { backgroundColor: c.fgFaint } : { backgroundColor: c.info }]} />
      <View style={styles.fill}>
        <Text numberOfLines={2} style={[styles.subject, { color: c.foreground }]}>
          {commit.subject}
        </Text>
        <Text numberOfLines={1} style={[styles.folder, { color: c.fgSubtle }]}>
          {[commit.short, commit.author, shortAge(new Date(commit.time * 1000).toISOString()), !pushed && 'not pushed'].filter(Boolean).join(' · ')}
        </Text>
        {refs.length > 0 && (
          <View style={styles.refs}>
            {refs.map((ref) => (
              <Text key={ref} numberOfLines={1} style={[styles.ref, { color: c.info, backgroundColor: c.infoSoft }]}>
                {ref}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  repo: { gap: 16 },
  note: { fontSize: 13.5, lineHeight: 19 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, padding: 12 },
  commitBox: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  message: { minHeight: 60, maxHeight: 160, paddingHorizontal: 14, paddingTop: 13, paddingBottom: 6, fontSize: 16, textAlignVertical: 'top', ...noFocusRing },
  commitFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, paddingRight: 9, paddingBottom: 9 },
  what: { flex: 1, fontSize: 13 },
  clean: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  all: { fontSize: 13, fontWeight: '500' },
  file: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  fileOpen: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 6, paddingVertical: 6 },
  letter: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontSize: 12, fontWeight: '600' },
  fileName: { fontSize: 14.5 },
  gone: { textDecorationLine: 'line-through' },
  folder: { fontSize: 12.5, lineHeight: 17 },
  more: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  commit: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  subject: { fontSize: 14, lineHeight: 19 },
  refs: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, paddingTop: 5 },
  ref: { maxWidth: 220, fontFamily: monoFont, fontSize: 11, borderRadius: 5, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 2 },
})
