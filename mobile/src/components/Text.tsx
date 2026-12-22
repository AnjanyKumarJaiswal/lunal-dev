import { type ComponentRef, createContext, type Ref, use } from 'react'
import { Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps } from 'react-native'
import { sansFont } from '@/lib/theme'

/*
 * React Native has no default font to set, so all text goes through these two:
 * Inter unless the style names another. Import them, never react-native's own.
 */

/** Text inside text takes its parent's font (a colored word in a line of code stays mono). */
const Nested = createContext(false)

export function Text({ style, children, ...props }: TextProps & { ref?: Ref<ComponentRef<typeof NativeText>> }) {
  const nested = use(Nested)
  const plain = typeof children === 'string' || typeof children === 'number'
  return (
    <NativeText {...props} style={nested ? style : [font, style]}>
      {nested || plain ? children : <Nested value={true}>{children}</Nested>}
    </NativeText>
  )
}

export function TextInput({ style, ...props }: TextInputProps & { ref?: Ref<ComponentRef<typeof NativeTextInput>> }) {
  return <NativeTextInput {...props} style={[font, style]} />
}

const font = { fontFamily: sansFont }
