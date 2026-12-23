import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import * as Clipboard from 'expo-clipboard'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import LoadFailed from '@/components/LoadFailed'
import { SkeletonRows } from '@/components/Motion'
import { promptText, showActions } from '@/components/Sheet'
import FileIcon from '@/components/tasks/FileIcon'
import WithSandbox, { isLocked } from '@/components/tasks/WithSandbox'
import { Text, TextInput } from '@/components/Text'
import { useRefresh } from '@/hooks/useRefresh'
import {
  type FileEntry,
  fileIndexQuery,
  type SearchMatch,
  type Task,
  useExplorerActions,
  useFileSearch,
  useTaskChanges,
  useTaskDir,
} from '@/hooks/useTasks'
import { apiErrorMessage } from '@/lib/api'
import { confirmDestructive, haptics, notify } from '@/lib/feedback'
import { changeStyle } from '@/lib/gitStatus'
import { suggestionsFor } from '@/lib/suggest'
import { monoFont, noFocusRing, ROW_HEIGHT, useColors } from '@/lib/theme'

/** Files: one folder a screen, so going back is a swipe, and a search over all of them. */
export default function FilesScreen() {
  return <WithSandbox>{(task) => <Files task={task} />}</WithSandbox>
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const parentOf = (path: string) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '')
const openFile = (taskId: string, path: string, line?: number) =>
  router.push({ pathname: '/tasks/[id]/file', params: { id: taskId, path, ...(line ? { line: String(line) } : {}) } })

function Files({ task }: { task: Task }) {
  const { path = '' } = useLocalSearchParams<{ path?: string }>()
  const c = useColors()
  const [query, setQuery] = useState('')
  const locked = isLocked(task)
  const actions = useFileActions(task, locked)
  return (
    <View style={[styles.fill, { backgroundColor: c.background }]}>
      <Stack.Screen
        options={{
          title: path ? nameOf(path) : 'Files',
          headerRight: locked
            ? undefined
            : () => (
                <IconButton
                  label="New file or folder"
                  ios="plus"
                  md="add"
                  size={20}
                  color={c.foreground}
                  onPress={() => actions.add(path)}
                />
              ),
        }}
      />
      <View style={[styles.field, { backgroundColor: c.wash, borderColor: c.border }]}>
        <Icon ios="magnifyingglass" md="search" size={17} color={c.fgSubtle} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search names and contents"
          placeholderTextColor={c.fgFaint}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search files by name and contents"
          style={[styles.input, { color: c.foreground }]}
        />
      </View>
      {query.trim() ? <Found taskId={task.id} query={query.trim()} /> : <Folder task={task} path={path} onHold={actions.hold} />}
    </View>
  )
}

function Folder({ task, path, onHold }: { task: Task; path: string; onHold: (entry: FileEntry) => void }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const listing = useTaskDir(task.id, path)
  const { changes, root } = useTaskChanges(task)
  const refresh = useRefresh(listing.refetch, root.refetch)
  // Every folder with a change somewhere in it.
  const touched = useMemo(() => {
    const folders = new Set<string>()
    for (const changed of changes.keys()) for (let at = parentOf(changed); at && !folders.has(at); at = parentOf(at)) folders.add(at)
    return folders
  }, [changes])

  if (listing.isError && !listing.data)
    return (
      <LoadFailed
        title="Couldn't read this folder"
        error={listing.error}
        retrying={listing.isFetching}
        onRetry={() => void listing.refetch()}
      />
    )
  if (!listing.data) {
    return (
      <View style={styles.loading}>
        <SkeletonRows />
      </View>
    )
  }
  return (
    <FlashList
      data={listing.data.entries}
      extraData={changes}
      keyExtractor={(entry) => entry.path}
      keyboardShouldPersistTaps="handled"
      refreshControl={refresh}
      renderItem={({ item }) => {
        const dir = item.type === 'dir'
        const status = changes.get(item.path)
        const style = status ? changeStyle(status) : null
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${dir ? 'Folder' : 'File'} ${item.name}${style ? `, ${style.title}` : ''}`}
            onPress={() =>
              dir ? router.push({ pathname: '/tasks/[id]/files', params: { id: task.id, path: item.path } }) : openFile(task.id, item.path)
            }
            onLongPress={() => onHold(item)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.wash }]}
          >
            <FileIcon name={item.name} folder={dir} size={20} />
            <Text
              numberOfLines={1}
              style={[
                styles.name,
                { color: style ? c[style.color] : c.foreground },
                item.name.startsWith('.') && !style && { color: c.fgMuted },
              ]}
            >
              {item.name}
            </Text>
            {style && <Text style={[styles.letter, { color: c[style.color] }]}>{style.label}</Text>}
            {dir && touched.has(item.path) && <View style={[styles.dot, { backgroundColor: c.warning }]} />}
            {dir && <Icon ios="chevron.right" md="chevron_right" size={14} color={c.fgFaint} />}
          </Pressable>
        )
      }}
      ListEmptyComponent={<EmptyState ios="folder" md="folder" title="This folder is empty" />}
      ListFooterComponent={
        listing.data.truncated ? (
          <Text style={[styles.note, { color: c.fgSubtle }]}>There's more here than can be listed. Search to find the rest.</Text>
        ) : null
      }
      contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
    />
  )
}

type FoundRow =
  | { kind: 'title'; text: string }
  | { kind: 'file'; path: string; count?: number }
  | { kind: 'match'; path: string; match: SearchMatch }

/** Files by name at once (every path is on the phone), then what's in them, from the sandbox. */
function Found({ taskId, query }: { taskId: string; query: string }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const [settled, setSettled] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setSettled(query), 260)
    return () => clearTimeout(timer)
  }, [query])
  const index = useQuery(fileIndexQuery(taskId))
  const inside = useFileSearch(
    taskId,
    settled.length >= 2 ? { query: settled, regex: false, matchCase: false, wholeWord: false, include: '', exclude: '' } : null,
  )
  const names = useMemo(
    () => suggestionsFor({ kind: '@', query, start: 0 }, [], index.data?.paths ?? null, 20).items.map((item) => item.key.slice(1)),
    [query, index.data],
  )
  const contents = settled === query && query.length >= 2 ? inside.data : undefined
  const looking = index.isPending || (query.length >= 2 && (settled !== query || inside.isFetching))

  const rows = useMemo<FoundRow[]>(
    () => [
      ...(names.length ? [{ kind: 'title', text: 'Files' } as const, ...names.map((path) => ({ kind: 'file', path }) as const)] : []),
      ...(contents?.files.length
        ? [
            { kind: 'title', text: `In files · ${contents.count}${contents.truncated ? '+' : ''}` } as const,
            ...contents.files.flatMap(({ path, matches }) => [
              { kind: 'file', path, count: matches.length } as const,
              ...matches.map((match) => ({ kind: 'match', path, match }) as const),
            ]),
          ]
        : []),
    ],
    [names, contents],
  )
  if (!rows.length && !looking) {
    const error = inside.error ?? index.error
    return (
      <EmptyState
        ios="magnifyingglass"
        md="search"
        title={error ? "Couldn't search" : 'No results'}
        line={error ? apiErrorMessage(error) : `Nothing matches “${query}”.`}
      />
    )
  }
  return (
    <FlashList
      data={rows}
      keyExtractor={(row, i) =>
        row.kind === 'title'
          ? row.text
          : row.kind === 'file'
            ? `${row.count ? 'in' : 'name'}:${row.path}`
            : `${row.path}:${row.match.line}:${i}`
      }
      getItemType={(row) => row.kind}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      renderItem={({ item }) => {
        if (item.kind === 'title') return <Text style={[styles.title, { color: c.fgMuted }]}>{item.text}</Text>
        if (item.kind === 'match') {
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => openFile(taskId, item.path, item.match.line)}
              style={({ pressed }) => [styles.match, pressed && { backgroundColor: c.wash }]}
            >
              <Text style={[styles.line, { color: c.fgFaint }]}>{item.match.line}</Text>
              <Text numberOfLines={2} style={[styles.code, { color: c.fgMuted }]}>
                {marked(item.match).map((part, i) =>
                  part.hit ? (
                    <Text key={i} style={{ color: c.foreground, backgroundColor: c.warningSoft }}>
                      {part.text}
                    </Text>
                  ) : (
                    part.text
                  ),
                )}
              </Text>
            </Pressable>
          )
        }
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => openFile(taskId, item.path)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.wash }]}
          >
            <FileIcon name={nameOf(item.path)} size={20} />
            <Text numberOfLines={1} style={[styles.found, { color: c.foreground }]}>
              {nameOf(item.path)}
            </Text>
            <Text numberOfLines={1} ellipsizeMode="head" style={[styles.where, { color: c.fgSubtle }]}>
              {parentOf(item.path)}
            </Text>
          </Pressable>
        )
      }}
      ListFooterComponent={looking ? <ActivityIndicator style={styles.looking} color={c.fgSubtle} /> : null}
      contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
    />
  )
}

/** The line without its indent, cut where it matches. Long before the match, its start is left out. */
const marked = ({ text, ranges }: SearchMatch) => {
  const first = ranges[0]?.[0] ?? 0
  const indent = Math.min(text.length - text.trimStart().length, first)
  const from = first - indent > 40 ? first - 30 : indent
  const parts: { text: string; hit: boolean }[] = from > indent ? [{ text: '…', hit: false }] : []
  let at = from
  for (const [start, end] of ranges) {
    if (start > at) parts.push({ text: text.slice(at, start), hit: false })
    parts.push({ text: text.slice(Math.max(start, at), end), hit: true })
    at = Math.max(at, end)
  }
  parts.push({ text: text.slice(at, at + 200), hit: false })
  return parts
}

/** New, rename, delete, copy the path. */
function useFileActions(task: Task, locked: boolean) {
  const c = useColors()
  const { create, rename, remove } = useExplorerActions(task.id)
  const failed = (error: unknown) => {
    haptics.error()
    notify("That didn't work", apiErrorMessage(error))
  }
  /** A name asked for, tidied; null if there's none, or it isn't one. */
  const askName = async (title: string, value: string, action: string) => {
    const name = (await promptText(title, value, action))?.trim().replace(/^\/+|\/+$/g, '')
    if (!name) return null
    if (!name.split('/').some((part) => part === '.' || part === '..')) return name
    notify('A name can’t be “.” or “..”.')
    return null
  }
  const make = async (folder: string, kind: 'file' | 'dir') => {
    const name = await askName(kind === 'dir' ? 'New folder' : 'New file', '', 'Create')
    if (!name) return
    const path = folder ? `${folder}/${name}` : name
    create.mutate(
      { path, kind },
      {
        onError: failed,
        onSuccess: () =>
          kind === 'file' ? openFile(task.id, path) : router.push({ pathname: '/tasks/[id]/files', params: { id: task.id, path } }),
      },
    )
  }
  const copy = (text: string) => {
    void Clipboard.setStringAsync(text)
    haptics.success()
  }
  return {
    add: (folder: string) =>
      showActions(undefined, [
        {
          label: 'New file',
          icon: <Icon ios="doc.badge.plus" md="note_add" color={c.fgMuted} />,
          onPress: () => void make(folder, 'file'),
        },
        {
          label: 'New folder',
          icon: <Icon ios="folder.badge.plus" md="create_new_folder" color={c.fgMuted} />,
          onPress: () => void make(folder, 'dir'),
        },
      ]),
    hold: (entry: FileEntry) => {
      haptics.press()
      const root = task.sandbox?.workPath
      showActions(entry.path, [
        {
          label: 'Copy path',
          icon: <Icon ios="doc.on.doc" md="content_copy" color={c.fgMuted} />,
          onPress: () => copy(root ? `${root}/${entry.path}` : entry.path),
        },
        {
          label: 'Copy relative path',
          icon: <Icon ios="doc.on.doc" md="content_copy" color={c.fgMuted} />,
          onPress: () => copy(entry.path),
        },
        ...(locked
          ? []
          : [
              {
                label: 'Rename',
                icon: <Icon ios="pencil" md="edit" color={c.fgMuted} />,
                onPress: async () => {
                  const name = await askName('Rename', entry.name, 'Rename')
                  if (!name || name === entry.name) return
                  const parent = parentOf(entry.path)
                  rename.mutate({ from: entry.path, to: parent ? `${parent}/${name}` : name }, { onError: failed })
                },
              },
              {
                label: 'Delete',
                icon: <Icon ios="trash" md="delete" color={c.danger} />,
                destructive: true,
                separated: true,
                onPress: async () => {
                  const what = entry.type === 'dir' ? `the folder “${entry.name}” and everything in it` : `“${entry.name}”`
                  if (await confirmDestructive(`Delete ${what}?`, "This can't be undone.", 'Delete'))
                    remove.mutate({ paths: [entry.path] }, { onError: failed })
                },
              },
            ]),
      ])
    },
  }
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  field: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, height: '100%', fontSize: 16, paddingVertical: 0, ...noFocusRing },
  loading: { paddingHorizontal: 16 },
  row: { minHeight: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  name: { flex: 1, fontSize: 15.5 },
  letter: { fontSize: 13, fontWeight: '600' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  note: { padding: 16, fontSize: 13, textAlign: 'center' },
  title: { fontSize: 13, fontWeight: '500', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  found: { flexShrink: 0, maxWidth: '62%', fontSize: 15 },
  where: { flex: 1, fontSize: 13 },
  match: { flexDirection: 'row', gap: 10, paddingLeft: 16, paddingRight: 16, paddingVertical: 7 },
  line: { minWidth: 30, textAlign: 'right', fontFamily: monoFont, fontSize: 11.5, lineHeight: 18 },
  code: { flex: 1, fontFamily: monoFont, fontSize: 12, lineHeight: 18 },
  looking: { padding: 20 },
})
