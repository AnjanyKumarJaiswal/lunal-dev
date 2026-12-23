import { FlashList } from '@shopify/flash-list'
import * as Clipboard from 'expo-clipboard'
import { Directory, File, Paths } from 'expo-file-system'
import { Image } from 'expo-image'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Platform, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SvgXml } from 'react-native-svg'
import { WebView } from 'react-native-webview'
import AboveKeyboard from '@/components/AboveKeyboard'
import Button from '@/components/Button'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import IconButton from '@/components/IconButton'
import LoadFailed from '@/components/LoadFailed'
import Loader from '@/components/Loader'
import Segmented from '@/components/Segmented'
import { showActions } from '@/components/Sheet'
import { CodeLine, gutterFor } from '@/components/tasks/Code'
import { Markdown, TaskContext } from '@/components/tasks/Markdown'
import WithSandbox, { isLocked } from '@/components/tasks/WithSandbox'
import { Text, TextInput } from '@/components/Text'
import { useLeaveGuard } from '@/hooks/useLeaveGuard'
import { type FileContent, type Task, useSaveTaskFile, useTaskChanges, useTaskFile } from '@/hooks/useTasks'
import { apiErrorMessage } from '@/lib/api'
import { linesOf } from '@/lib/diff'
import { haptics, notify } from '@/lib/feedback'
import { commentStarts, languageOf } from '@/lib/highlight'
import { monoFont, noFocusRing, useColors } from '@/lib/theme'

/** Longer than this a phone's text field stutters on every letter: read only. */
const MAX_EDIT = 200_000

const sizeOf = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`

/** One file: its code to read and edit, or a preview of a picture, a document, a film. */
export default function FileScreen() {
  const { path } = useLocalSearchParams<{ path: string }>()
  // Another file is another screen: nothing typed carries over.
  return <WithSandbox>{(task) => <Viewer key={path} task={task} path={path} />}</WithSandbox>
}

function Viewer({ task, path }: { task: Task; path: string }) {
  const { line } = useLocalSearchParams<{ line?: string }>()
  const c = useColors()
  const file = useTaskFile(task.id, path)
  const save = useSaveTaskFile(task.id)
  const { changes } = useTaskChanges(task)
  const [editing, setEditing] = useState(false)
  const [changed, setChanged] = useState(false)
  const markdown = /\.(md|mdx|markdown)$/i.test(path)
  const [view, setView] = useState<'preview' | 'code'>(line ? 'code' : 'preview')
  const draft = useRef('')
  useLeaveGuard(editing && changed)

  const name = path.slice(path.lastIndexOf('/') + 1)
  const data = file.data
  if (!data) {
    return (
      <>
        <Stack.Screen options={{ title: name }} />
        {file.isError ? (
          <LoadFailed title="Couldn't open this file" error={file.error} retrying={file.isFetching} onRetry={() => void file.refetch()} />
        ) : (
          <Loader />
        )}
      </>
    )
  }
  const text = data.tooLarge ? null : data.content
  const svg = data.mime === 'image/svg+xml'
  const both = text !== null && (markdown || svg)
  const showsCode = text !== null && (both ? view === 'code' : data.kind === 'text')
  const editable = text !== null && text.length <= MAX_EDIT && !isLocked(task)

  const start = () => {
    draft.current = text ?? ''
    setChanged(false)
    setView('code')
    setEditing(true)
  }
  const done = () => {
    if (!changed) return setEditing(false)
    save.mutate(
      { path, content: draft.current },
      {
        onSuccess: () => {
          haptics.success()
          setEditing(false)
          setChanged(false)
        },
        onError: (error) => {
          haptics.error()
          notify("Couldn't save", apiErrorMessage(error))
        },
      },
    )
  }
  const more = () =>
    showActions(path, [
      ...(changes.has(path)
        ? [
            {
              label: 'Show changes',
              icon: <Icon ios="plus.forwardslash.minus" md="difference" color={c.fgMuted} />,
              // "XY": only staged when nothing's changed since.
              onPress: () =>
                router.push({
                  pathname: '/tasks/[id]/diff',
                  params: { id: task.id, path, side: changes.get(path)![1] === ' ' ? 'staged' : 'working' },
                }),
            },
          ]
        : []),
      ...(text !== null
        ? [
            {
              label: 'Copy contents',
              icon: <Icon ios="doc.on.doc" md="content_copy" color={c.fgMuted} />,
              onPress: () => {
                void Clipboard.setStringAsync(text)
                haptics.success()
              },
            },
          ]
        : []),
      { label: 'Copy path', icon: <Icon ios="link" md="link" color={c.fgMuted} />, onPress: () => void Clipboard.setStringAsync(path) },
      ...(Platform.OS === 'ios' && (text !== null || data.base64)
        ? [
            {
              label: 'Share',
              icon: <Icon ios="square.and.arrow.up" md="ios_share" color={c.fgMuted} />,
              onPress: () => void Share.share({ url: onDisk(data, name) }).catch(() => {}),
            },
          ]
        : []),
    ])

  return (
    <>
      <Stack.Screen
        options={{
          title: name,
          headerRight: () => (
            <View style={styles.right}>
              {editing ? (
                <Button small label={changed ? 'Save' : 'Done'} loading={save.isPending} onPress={done} />
              ) : (
                <>
                  {editable && <IconButton label="Edit" ios="pencil" md="edit" color={c.foreground} onPress={start} />}
                  <IconButton label="More" ios="ellipsis" md="more_horiz" color={c.foreground} onPress={more} />
                </>
              )}
            </View>
          ),
        }}
      />
      {both && !editing && (
        <View style={styles.switch}>
          <Segmented
            label="View as"
            value={view}
            onChange={setView}
            options={[
              { value: 'preview', label: 'Preview' },
              { value: 'code', label: 'Code' },
            ]}
          />
        </View>
      )}
      {editing ? (
        <Editor
          initial={text ?? ''}
          name={name}
          onChange={(next) => {
            draft.current = next
            setChanged(next !== text)
          }}
        />
      ) : showsCode ? (
        <Code text={text} path={path} at={Number(line) || undefined} />
      ) : (
        <Preview task={task} data={data} markdown={markdown} />
      )}
    </>
  )
}

function Code({ text, path, at }: { text: string; path: string; at?: number }) {
  const insets = useSafeAreaInsets()
  const language = useMemo(() => languageOf(path), [path])
  const lines = useMemo(() => linesOf(text), [text])
  const inside = useMemo(() => commentStarts(lines, language), [lines, language])
  const gutter = gutterFor(lines.length)
  if (!text) return <EmptyState ios="doc" md="description" title="This file is empty" />
  return (
    <FlashList
      data={lines}
      keyExtractor={(_, i) => String(i)}
      // A little above it, so what leads to it shows too.
      initialScrollIndex={at ? Math.max(0, Math.min(at, lines.length) - 6) : undefined}
      renderItem={({ item, index }) => (
        <CodeLine
          text={item}
          number={index + 1}
          gutter={gutter}
          language={language}
          inComment={inside[index] === 1}
          marked={index + 1 === at}
        />
      )}
      contentContainerStyle={{ paddingTop: 4, paddingBottom: insets.bottom + 24 }}
    />
  )
}

/** The system's own text field, which keeps its text itself: a long file isn't sent back and forth on every letter. */
function Editor({ initial, name, onChange }: { initial: string; name: string; onChange: (text: string) => void }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  return (
    <AboveKeyboard>
      <TextInput
        defaultValue={initial}
        onChangeText={onChange}
        multiline
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        smartInsertDelete={false}
        accessibilityLabel={`Contents of ${name}`}
        style={[styles.editor, { color: c.foreground, paddingBottom: insets.bottom + 12 }]}
      />
    </AboveKeyboard>
  )
}

/** A folder of its own in the phone's cache: a sandbox's file can't land on one of the app's. */
const opened = new Directory(Paths.cache, 'opened')

/** The file written there, for what only opens from a file. */
const onDisk = (data: FileContent, name: string) => {
  if (!opened.exists) opened.create({ intermediates: true })
  const file = new File(opened, name)
  file.create({ overwrite: true })
  if (data.base64) file.write(data.base64, { encoding: 'base64' })
  else file.write(data.content ?? '')
  return file.uri
}

function Preview({ task, data, markdown }: { task: Task; data: FileContent; markdown: boolean }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const context = useMemo(
    () => ({ taskId: task.id, root: task.workPath ?? task.sandbox?.workPath }),
    [task.id, task.workPath, task.sandbox?.workPath],
  )
  if (data.tooLarge) return <EmptyState ios="doc" md="description" title="Too large to show" line={`This file is ${sizeOf(data.size)}.`} />
  if (markdown && data.content !== null) {
    return (
      <TaskContext.Provider value={context}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
          <Markdown text={data.content} />
        </ScrollView>
      </TaskContext.Provider>
    )
  }
  const zoom = {
    maximumZoomScale: 6,
    minimumZoomScale: 1,
    centerContent: true,
    contentContainerStyle: styles.center,
    style: { backgroundColor: c.wash },
  }
  if (data.mime === 'image/svg+xml' && data.content !== null) {
    return (
      <ScrollView {...zoom}>
        <SvgXml
          xml={data.content}
          width={width - 48}
          height={Math.min(width, height * 0.6)}
          fallback={<Text style={{ color: c.fgMuted }}>Couldn't draw this SVG.</Text>}
        />
      </ScrollView>
    )
  }
  if (data.kind === 'image' && data.base64) {
    return (
      <ScrollView {...zoom}>
        <Image
          source={`data:${data.mime ?? 'image/png'};base64,${data.base64}`}
          contentFit="contain"
          style={{ width, height: height * 0.7 }}
          accessibilityLabel={data.path}
        />
      </ScrollView>
    )
  }
  if (data.base64 && (data.kind === 'video' || data.kind === 'audio' || (data.kind === 'pdf' && Platform.OS === 'ios')))
    return <Media data={data} />
  return (
    <EmptyState
      ios="doc"
      md="description"
      title={data.kind === 'pdf' ? "PDFs can't be shown here" : 'Binary file'}
      line={`It's ${sizeOf(data.size)}.`}
    />
  )
}

/** The system's viewer for a PDF, a film or a sound. iOS opens it from a file, Android's web view plays it from the page. */
function Media({ data }: { data: FileContent }) {
  const [uri, setUri] = useState<string | null>(null)
  useEffect(() => {
    if (Platform.OS === 'ios') setUri(onDisk(data, data.path.slice(data.path.lastIndexOf('/') + 1)))
  }, [data])
  if (Platform.OS === 'ios')
    return uri ? (
      <WebView
        source={{ uri }}
        originWhitelist={['file://*']}
        allowingReadAccessToURL={opened.uri}
        allowsInlineMediaPlayback
        style={styles.fill}
      />
    ) : null
  // The type comes from core's own list, never from the file.
  const tag = data.kind === 'video' ? 'video' : 'audio'
  return (
    <WebView
      originWhitelist={['about:blank']}
      source={{
        html: `<body style="margin:0;height:100vh;display:grid;place-items:center;background:#000"><${tag} controls style="max-width:100%;max-height:100%" src="data:${data.mime};base64,${data.base64}"></${tag}>`,
      }}
      style={styles.fill}
    />
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  switch: { paddingHorizontal: 16, paddingBottom: 8 },
  editor: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
    fontFamily: monoFont,
    fontSize: 13,
    lineHeight: 20,
    textAlignVertical: 'top',
    ...noFocusRing,
  },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
})
