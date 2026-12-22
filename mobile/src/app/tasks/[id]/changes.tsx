import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import { Section } from '@/components/Card'
import EmptyState from '@/components/EmptyState'
import { GitHubIcon } from '@/components/BrandIcons'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import LoadFailed from '@/components/LoadFailed'
import { SkeletonRows } from '@/components/Motion'
import Page from '@/components/Page'
import { type Choice, type PickerPage, usePicker } from '@/components/Picker'
import { promptText, showActions } from '@/components/Sheet'
import WithSandbox, { isLocked } from '@/components/tasks/WithSandbox'
import { Text } from '@/components/Text'
import TextField from '@/components/TextField'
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
import { monoFont, useColors } from '@/lib/theme'
import { shortAge } from '@/lib/time'

/** Changes: what differs in each repo, to look at, stage, commit and push, then its recent commits. */
export default function ChangesScreen() {
  return <WithSandbox>{(task) => <Changes task={task} />}</WithSandbox>
}

function Changes({ task }: { task: Task }) {
  const { changes, root } = useTaskChanges(task)
  const git = useTaskGit(task)
  const refresh = useRefresh(root.refetch, git.refetch)
  const repos = git.data?.repos ?? []
  const failed = (!root.data && root.error) || (!git.data && git.error)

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
        <Repo key={repo.fullName} task={task} repo={repo} several={repos.length > 1} changes={changes} />
      ))}
      <PullRequest task={task} repos={repos} changed={changes.size > 0} />
      {repos.map((repo) => (
        <Commits key={repo.fullName} repo={repo} several={repos.length > 1} />
      ))}
    </Page>
  )
}

type Changed = { path: string; code: string }
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

function Repo({ task, repo, several, changes }: { task: Task; repo: GitRepoState; several: boolean; changes: Map<string, string> }) {
  const c = useColors()
  const [message, setMessage] = useState('')
  const run = useGitRun(task.id)
  const stage = useGitStage(task.id)
  const discard = useGitDiscard(task.id)
  const busy = run.isPending
  const locked = isLocked(task)
  const target = repo.upstream ?? `origin/${repo.branch}`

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
    stage.mutate({ repo: repo.fullName, paths: files.map((file) => file.path), stage: on }, { onError: failed(on ? "Couldn't stage" : "Couldn't unstage") })

  const menu = useGitMenu({ repo, busy, staged: staged.length, unstaged: unstaged.length, exec, commit })
  const moves = repo.ahead > 0 || repo.behind > 0 || !repo.upstream
  const dirty = staged.length + unstaged.length > 0

  return (
    <View style={styles.repo}>
      <View style={styles.repoHead}>
        <View style={styles.fill}>
          {several && (
            <Text numberOfLines={1} style={[styles.repoName, { color: c.foreground }]}>
              {repo.fullName}
            </Text>
          )}
          <View style={styles.branch}>
            <Icon ios="arrow.triangle.branch" md="account_tree" size={13} color={c.fgSubtle} />
            <Text numberOfLines={1} style={[styles.branchName, { color: c.fgMuted }]}>
              {repo.branch}
            </Text>
            {(repo.ahead > 0 || repo.behind > 0) && (
              <Text style={[styles.counts, { color: c.fgSubtle }]}>{[repo.behind > 0 && `${repo.behind}↓`, repo.ahead > 0 && `${repo.ahead}↑`].filter(Boolean).join(' ')}</Text>
            )}
          </View>
        </View>
        {!locked && <IconButton label={`Git actions for ${repo.fullName}`} ios="ellipsis" md="more_horiz" loading={busy} onPress={() => menu()} />}
      </View>

      {locked && <Text style={[styles.note, { color: c.fgSubtle }]}>{task.archived ? 'This task is archived.' : 'The agent is working: changes can be committed once it stops.'}</Text>}
      {repo.inProgress && !locked && (
        <View style={[styles.progress, { backgroundColor: c.warningSoft }]}>
          <Text style={[styles.note, styles.fill, { color: c.warning }]}>{repo.inProgress === 'rebase' ? 'Rebase' : 'Merge'} in progress: fix the conflicts, stage them, then commit.</Text>
          <Button small variant="secondary" label="Abort" onPress={() => void exec({ op: 'abort' }, 'Abort')} />
        </View>
      )}

      {!locked && dirty && (
        <>
          <TextField
            label={staged.length ? `Commit ${plural(staged.length, 'staged file')}` : 'Commit everything'}
            value={message}
            onChangeText={setMessage}
            placeholder={`Message for “${repo.branch}”`}
            multiline
            autoCapitalize="sentences"
            autoCorrect
            style={styles.message}
          />
          <View style={styles.actions}>
            <View style={styles.fill}>
              <Button label="Commit" variant="secondary" disabled={!message.trim() || busy} onPress={() => void commit()} />
            </View>
            <View style={styles.fill}>
              <Button label="Commit and push" loading={busy} disabled={!message.trim()} onPress={() => void commit('push')} />
            </View>
          </View>
        </>
      )}
      {!locked && !dirty && moves && (
        <Button
          loading={busy}
          label={repo.upstream ? `Sync ${[repo.behind > 0 && `${repo.behind}↓`, repo.ahead > 0 && `${repo.ahead}↑`].filter(Boolean).join(' ')}` : 'Publish branch'}
          onPress={() => void (repo.upstream ? exec({ op: 'sync' }, 'Sync') : exec({ op: 'push' }, 'Publish'))}
        />
      )}

      {!dirty && (
        <Section>
          <View style={styles.clean}>
            <Icon ios="checkmark.circle" md="check_circle" size={20} color={c.fgSubtle} />
            <Text style={[styles.note, { color: c.fgMuted }]}>No changes to commit{repo.upstream ? `, compared with ${target}` : ''}.</Text>
          </View>
        </Section>
      )}
      <Files
        title="Staged"
        side="staged"
        files={staged}
        folder={repo.folder}
        locked={locked}
        taskId={task.id}
        all={{ label: 'Unstage all', run: () => void exec({ op: 'unstageAll' }, 'Unstage all') }}
        onToggle={(file) => setStaged([file], false)}
      />
      <Files
        title="Changes"
        side="working"
        files={unstaged}
        folder={repo.folder}
        locked={locked}
        taskId={task.id}
        all={{ label: 'Stage all', run: () => void exec({ op: 'stageAll' }, 'Stage all') }}
        onToggle={(file) => setStaged([file], true)}
        onDiscard={(file) => void drop([file])}
      />
    </View>
  )
}

const PAGE = 60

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
          <Text accessibilityRole="button" suppressHighlighting onPress={all.run} style={[styles.all, { color: c.foreground }]}>
            {all.label}
          </Text>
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
              <Text style={[styles.letter, { color: c[style.color] }]}>{style.label}</Text>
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

/** Opens a pull request with the work so far, or the one that's there. */
function PullRequest({ task, repos, changed }: { task: Task; repos: GitRepoState[]; changed: boolean }) {
  const c = useColors()
  const open = useOpenTaskPullRequest(task.id)
  const links = (task.sandbox?.repos ?? []).filter((repo) => repo.pullRequestUrl)
  const ahead = repos.some((repo) => repo.ahead > 0 || !repo.upstream)
  const ownBranch = task.sandbox?.repos.some((repo) => repo.branch !== repo.baseBranch)
  const canOpen = !isLocked(task) && ownBranch && (changed || ahead || !links.length)
  if (!links.length && !canOpen) return null
  return (
    <View style={styles.pulls}>
      {links.map((repo) => (
        <Button
          key={repo.fullName}
          variant="secondary"
          icon={<GitHubIcon size={16} color={c.foreground} />}
          label={links.length > 1 ? `View pull request · ${repo.fullName.split('/')[1]}` : 'View pull request'}
          onPress={() => void WebBrowser.openBrowserAsync(repo.pullRequestUrl!)}
        />
      ))}
      {canOpen && (
        <Button
          variant="secondary"
          loading={open.isPending}
          label={links.length ? 'Update pull request' : 'Open pull request'}
          icon={<Icon ios="arrow.triangle.pull" md="merge" size={16} color={c.foreground} />}
          onPress={() =>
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
          }
        />
      )}
      {open.isPending && <Text style={[styles.note, styles.center, { color: c.fgSubtle }]}>Committing and pushing the work…</Text>}
    </View>
  )
}

/** Recent commits, newest first: those not pushed yet are marked. */
function Commits({ repo, several }: { repo: GitRepoState; several: boolean }) {
  const [shown, setShown] = useState(8)
  const c = useColors()
  if (!repo.commits.length) return null
  return (
    <Section title={several ? `Commits · ${repo.fullName.split('/')[1]}` : 'Commits'}>
      {repo.commits.slice(0, shown).map((commit, i) => (
        <Commit key={commit.hash} commit={commit} pushed={i >= repo.ahead} first={i === 0} />
      ))}
      {repo.commits.length > shown && (
        <Pressable accessibilityRole="button" onPress={() => setShown(repo.commits.length)} style={({ pressed }) => [styles.more, { borderTopColor: c.border }, pressed && { backgroundColor: c.wash }]}>
          <Text style={[styles.note, { color: c.fgMuted }]}>Show {repo.commits.length - shown} more</Text>
        </Pressable>
      )}
    </Section>
  )
}

function Commit({ commit, pushed, first }: { commit: GitCommit; pushed: boolean; first: boolean }) {
  const c = useColors()
  const refs = commit.refs.map((ref) => ref.replace(/^HEAD -> /, '').replace(/^tag: /, '')).filter((ref) => ref !== 'HEAD' && !ref.endsWith('/HEAD'))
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
  center: { textAlign: 'center' },
  repo: { gap: 14 },
  repoHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4, minHeight: 36 },
  repoName: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  branch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  branchName: { flexShrink: 1, fontFamily: monoFont, fontSize: 13 },
  counts: { fontSize: 13, fontVariant: ['tabular-nums'] },
  note: { fontSize: 13.5, lineHeight: 19 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, padding: 12 },
  message: { minHeight: 64, maxHeight: 160 },
  actions: { flexDirection: 'row', gap: 10 },
  clean: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  all: { fontSize: 13, fontWeight: '500', paddingVertical: 2 },
  file: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  fileOpen: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 6, paddingVertical: 6 },
  letter: { width: 14, textAlign: 'center', fontSize: 13, fontWeight: '600' },
  fileName: { fontSize: 14.5 },
  gone: { textDecorationLine: 'line-through' },
  folder: { fontSize: 12.5, lineHeight: 17 },
  more: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  pulls: { gap: 8 },
  commit: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  subject: { fontSize: 14, lineHeight: 19 },
  refs: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, paddingTop: 5 },
  ref: { maxWidth: 220, fontFamily: monoFont, fontSize: 11, borderRadius: 5, overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 2 },
})
