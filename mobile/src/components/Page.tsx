import type { ReactNode, Ref } from 'react'
import { type RefreshControlProps, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** A scrolling page of cards and fields. The field being typed in stays above the keyboard, moving with it. */
export default function Page({
  children,
  refreshControl,
  bottom = 0,
  style,
  ref,
}: {
  children: ReactNode
  refreshControl?: React.ReactElement<RefreshControlProps>
  /** Room for a bar that floats over the end of the page. */
  bottom?: number
  style?: StyleProp<ViewStyle>
  /** To scroll it. */
  ref?: Ref<KeyboardAwareScrollViewRef>
}) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAwareScrollView
      ref={ref}
      bottomOffset={24 + bottom}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      refreshControl={refreshControl}
      contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 + bottom }, style]}
    >
      {children}
    </KeyboardAwareScrollView>
  )
}

const styles = StyleSheet.create({ page: { padding: 16, gap: 24 } })
