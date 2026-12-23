import { memo } from 'react'
import { SvgXml } from 'react-native-svg'
import icons from '@/components/tasks/fileIcons.json'
import { useIsDark } from '@/lib/theme'

type Names = Record<string, string>
const svgs: Names = icons.svgs
const maps = { dark: icons, light: icons.light } as { dark: { names: Names; extensions: Names }; light: { names: Names; extensions: Names } }

/** By its exact name, else by its longest known extension (d.ts before ts), as VS Code does. */
const iconOf = (name: string, dark: boolean) => {
  const lower = name.toLowerCase()
  const find = (key: 'names' | 'extensions', text: string) => (!dark && maps.light[key][text]) || maps.dark[key][text]
  const byName = find('names', lower)
  if (byName) return byName
  const parts = lower.split('.')
  for (let i = 1; i < parts.length; i++) {
    const byExtension = find('extensions', parts.slice(i).join('.'))
    if (byExtension) return byExtension
  }
  return icons.file
}

/** A file's icon, web's own (Material Icon Theme; scripts/build-file-icons.mjs). */
export default memo(function FileIcon({ name, size = 18 }: { name: string; size?: number }) {
  return <SvgXml xml={svgs[iconOf(name, useIsDark())] ?? svgs[icons.file]!} width={size} height={size} />
})
