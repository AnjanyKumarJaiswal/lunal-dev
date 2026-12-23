import { FlashList } from '@shopify/flash-list'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import EmptyState from '@/components/EmptyState'
import IconButton from '@/components/IconButton'
import LoadFailed from '@/components/LoadFailed'
import Loader from '@/components/Loader'
import { CodeLine, gutterFor } from '@/components/tasks/Code'
import WithSandbox from '@/components/tasks/WithSandbox'
import { Text } from '@/components/Text'
import { type Task, useGitFile, useTaskFile } from '@/hooks/useTasks'
import { ApiError } from '@/lib/api'
import { type DiffRow, diffRows, linesOf } from '@/lib/diff'
import { commentStarts, languageOf } from '@/lib/highlight'
import { useColors } from '@/lib/theme'

/** What changed in one file: what's staged, or what isn't yet. */
export default function DiffScreen() {
  return <WithSandbox>{(task) => <Diff task={task} />}</WithSandbox>
}

function Diff({ task }: { task: Task }) {
  const { path, side } = useLocalSearchParams<{ path: string; side?: 'staged' | 'working' }>()
  const c = useColors()
  const insets = useSafeAreaInsets()
  const [whole, setWhole] = useState(false)
  const staged = side === 'staged'
  const before = useGitFile(task.id, path, staged ? 'HEAD' : 'index')
  const index = useGitFile(task.id, path, 'index', staged)
  const file = useTaskFile(task.id, staged ? null : path)

  // Gone from disk: everything in it was removed.
  const deleted = !staged && file.error instanceof ApiError && file.error.status === 404
  const now = staged ? index : file
  const ready = !!before.data && (deleted || !!now.data)
  const plain =
    !ready ||
    before.data!.binary ||
    before.data!.tooLarge ||
    (staged ? !!index.data?.binary || !!index.data?.tooLarge : !deleted && (file.data!.tooLarge || file.data!.content === null))
  const old = before.data?.content ?? ''
  const current = staged ? (index.data?.content ?? '') : deleted ? '' : (file.data?.content ?? '')
  const diff = useMemo(() => (plain ? null : diffRows(old, current, whole ? Infinity : 3)), [plain, old, current, whole])
  const language = useMemo(() => languageOf(path), [path])
  // Which lines start inside a comment, in each version: a diff may show only its middle.
  const comments = useMemo(
    () => (plain ? null : { old: commentStarts(linesOf(old), language), now: commentStarts(linesOf(current), language) }),
    [plain, old, current, language],
  )
  const name = path.slice(path.lastIndexOf('/') + 1)
  const failed = before.error ?? (deleted ? null : now.error)

  const header = (
    <Stack.Screen
      options={{
        title: name,
        headerRight:
          deleted || (staged && index.data && !index.data.exists)
            ? undefined
            : () => (
                <IconButton
                  label="Open file"
                  ios="doc.text"
                  md="description"
                  color={c.foreground}
                  onPress={() => router.push({ pathname: '/tasks/[id]/file', params: { id: task.id, path } })}
                />
              ),
      }}
    />
  )
  if (!ready) {
    return (
      <>
        {header}
        {failed ? (
          <LoadFailed
            title="Couldn't read this file"
            error={failed}
            retrying={before.isFetching || now.isFetching}
            onRetry={() => void Promise.all([before.refetch(), now.refetch()])}
          />
        ) : (
          <Loader />
        )}
      </>
    )
  }
  if (!diff) {
    return (
      <>
        {header}
        <EmptyState ios="doc" md="description" title="Can't show this change" line="The file isn't text, or it's too large." />
      </>
    )
  }
  const last = diff.rows.at(-1)
  const gutter = gutterFor(last ? (last.kind === 'gap' ? last.from + last.count : Math.max(last.after ?? 0, last.before ?? 0)) : 0)
  return (
    <>
      {header}
      <FlashList
        data={diff.rows}
        // Rows only change when the file does, and then all of them may.
        keyExtractor={(row, i) => `${row.kind}${i}`}
        getItemType={(row) => row.kind}
        renderItem={({ item }: { item: DiffRow }) =>
          item.kind === 'gap' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Show ${item.count} unchanged lines`}
              onPress={() => setWhole(true)}
              style={({ pressed }) => [styles.gap, { backgroundColor: pressed ? c.washStrong : c.wash }]}
            >
              <Text style={[styles.gapText, { color: c.fgSubtle }]}>
                {item.count} unchanged {item.count === 1 ? 'line' : 'lines'}
              </Text>
            </Pressable>
          ) : (
            <CodeLine
              text={item.text}
              number={item.after ?? item.before}
              gutter={gutter}
              language={language}
              inComment={(item.after ? comments?.now[item.after - 1] : comments?.old[item.before! - 1]) === 1}
              tone={item.kind === 'same' ? undefined : item.kind}
            />
          )
        }
        ListHeaderComponent={
          <View style={styles.head}>
            <Text numberOfLines={2} style={[styles.path, { color: c.fgSubtle }]}>
              {path}
            </Text>
            <Text style={[styles.counts, { color: c.fgMuted }]}>
              <Text style={{ color: c.success }}>+{diff.added}</Text> <Text style={{ color: c.danger }}>−{diff.removed}</Text>
              {`  ${staged ? 'Staged' : 'Not staged'}${deleted ? ' · deleted' : ''}`}
            </Text>
          </View>
        }
        ListEmptyComponent={<EmptyState ios="equal.circle" md="equal" title="No changes in this file" />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
    </>
  )
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12, gap: 4 },
  path: { fontSize: 13, lineHeight: 18 },
  counts: { fontSize: 13, fontWeight: '500', fontVariant: ['tabular-nums'] },
  gap: { height: 34, justifyContent: 'center', alignItems: 'center', marginVertical: 4 },
  gapText: { fontSize: 12.5 },
})
