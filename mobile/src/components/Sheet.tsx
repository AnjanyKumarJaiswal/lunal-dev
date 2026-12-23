import { Redirect, router } from 'expo-router'
import { type ReactNode, useEffect, useState } from 'react'
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import BottomSheet, { SHEET_GAP, SheetScroll, useSheet } from '@/components/BottomSheet'
import Button from '@/components/Button'
import { Text } from '@/components/Text'
import TextField from '@/components/TextField'
import { ROW_HEIGHT, useColors } from '@/lib/theme'

/*
 * A list of actions (a thread's long-press menu), in the app's bottom sheet
 * (app/actions.tsx), and a one-field prompt (Rename): iOS's own, and elsewhere the
 * same drawn here, from <SheetHost /> in the root layout.
 */

export type SheetAction = {
  label: string
  icon?: ReactNode
  destructive?: boolean
  disabled?: boolean
  /** A hairline above it, as web's menu separator. */
  separated?: boolean
  onPress: () => void
}

type SheetLook = {
  /** Boxes, three to a row, the icon over the label, for equal choices. What's left over shares the last row. */
  tiles?: boolean
  /** A quiet line under them. */
  note?: string
}

let asked: ({ title?: string; actions: SheetAction[] } & SheetLook) | null = null

/** What an action does runs once the sheet has closed. */
export function showActions(title: string | undefined, actions: SheetAction[], look?: SheetLook) {
  asked = { title, actions, ...look }
  router.navigate('/actions')
}

/** `label`: what's asked for, where it isn't a name. */
type Ask = { label?: string; numeric?: boolean }
type Request = Ask & { title: string; value: string; action: string; resolve: (value: string | null) => void }

let open: ((request: Request) => void) | null = null

/** Asks for one line of text; null if cancelled. */
export function promptText(title: string, value: string, action = 'Save', ask: Ask = {}): Promise<string | null> {
  if (Platform.OS === 'ios') {
    return new Promise((resolve) =>
      Alert.prompt(
        title,
        ask.label,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
          { text: action, onPress: (text?: string) => resolve(text ?? null) },
        ],
        'plain-text',
        value,
        ask.numeric ? 'number-pad' : undefined,
      ),
    )
  }
  return new Promise((resolve) => (open ? open({ ...ask, title, value, action, resolve }) : resolve(null)))
}

export function SheetHost() {
  const [request, setRequest] = useState<Request | null>(null)
  useEffect(() => {
    open = setRequest
    return () => {
      open = null
    }
  }, [])

  const done = (value: string | null) => {
    request?.resolve(value)
    setRequest(null)
  }

  return (
    <Modal visible={!!request} transparent animationType="fade" onRequestClose={() => done(null)} statusBarTranslucent>
      {request && <Prompt request={request} onDone={done} />}
    </Modal>
  )
}

/** The sheet `showActions` opens. */
export function ActionsSheet() {
  const c = useColors()
  const [request] = useState(asked)
  if (!request) return <Redirect href="/" />
  return (
    <BottomSheet title={request.title}>
      {request.tiles ? <Tiles actions={request.actions} /> : <Actions actions={request.actions} />}
      {request.note ? <Text style={[styles.note, { color: c.fgSubtle }]}>{request.note}</Text> : null}
    </BottomSheet>
  )
}

function Actions({ actions }: { actions: SheetAction[] }) {
  const c = useColors()
  const { close } = useSheet()
  return (
    <SheetScroll contentContainerStyle={styles.actions}>
      {actions.map((action) => (
        <View key={action.label}>
          {action.separated && <View style={[styles.separator, { backgroundColor: c.border }]} />}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!action.disabled }}
            disabled={action.disabled}
            onPress={() => close(action.onPress)}
            style={({ pressed }) => [styles.action, { opacity: action.disabled ? 0.55 : 1 }, pressed && { backgroundColor: c.washStrong }]}
          >
            {action.icon}
            <Text style={[styles.actionLabel, { color: action.destructive ? c.danger : c.foreground }]}>{action.label}</Text>
          </Pressable>
        </View>
      ))}
    </SheetScroll>
  )
}

function Tiles({ actions }: { actions: SheetAction[] }) {
  const c = useColors()
  const { close } = useSheet()
  const rows = Array.from({ length: Math.ceil(actions.length / 3) }, (_, i) => actions.slice(i * 3, i * 3 + 3))
  return (
    <SheetScroll contentContainerStyle={styles.tiles}>
      {rows.map((row, i) => (
        <View key={i} style={styles.tileRow}>
          {row.map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              accessibilityState={{ disabled: !!action.disabled }}
              disabled={action.disabled}
              onPress={() => close(action.onPress)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: pressed ? c.washStrong : c.wash, borderColor: c.border, opacity: action.disabled ? 0.55 : 1 },
              ]}
            >
              {action.icon}
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.tileLabel, { color: c.foreground }]}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
    </SheetScroll>
  )
}

function Prompt({ request, onDone }: { request: Request; onDone: (value: string | null) => void }) {
  const c = useColors()
  const [value, setValue] = useState(request.value)
  return (
    <KeyboardAvoidingView style={styles.center} behavior="padding">
      <Pressable accessibilityLabel="Close" style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} onPress={() => onDone(null)} />
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardTitle, { color: c.foreground }]}>{request.title}</Text>
        <TextField
          label={request.label ?? 'Name'}
          keyboardType={request.numeric ? 'number-pad' : undefined}
          value={value}
          onChangeText={setValue}
          autoFocus
          selectTextOnFocus
          maxLength={200}
          returnKeyType="done"
          onSubmitEditing={() => onDone(value)}
        />
        <View style={styles.cardActions}>
          <View style={styles.cardButton}>
            <Button label="Cancel" variant="ghost" onPress={() => onDone(null)} />
          </View>
          <View style={styles.cardButton}>
            <Button label={request.action} onPress={() => onDone(value)} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  separator: { height: StyleSheet.hairlineWidth, marginTop: 2, marginBottom: 6, marginHorizontal: 12 },
  actions: { gap: SHEET_GAP },
  action: { height: ROW_HEIGHT + 4, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 10 },
  actionLabel: { fontSize: 16 },
  tiles: { gap: 8, paddingHorizontal: 8, paddingTop: 4 },
  tileRow: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 6,
  },
  tileLabel: { fontSize: 14, fontWeight: '500' },
  note: { fontSize: 12.5, textAlign: 'center', paddingTop: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 20, gap: 16 },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  cardActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  cardButton: { minWidth: 96 },
})
