import { memo } from 'react'
import { SvgXml } from 'react-native-svg'
import icons from '@/components/tasks/fileIcons.json'
import { useIsDark } from '@/lib/theme'

type Names = Record<string, string>
const svgs: Names = icons.svgs
type Maps = { names: Names; extensions: Names; folders: Names }
const maps = { dark: icons, light: icons.light } as { dark: Maps; light: Maps }

/** By its exact name, else (a file) by its longest known extension (d.ts before ts), as VS Code does. */
const iconOf = (name: string, folder: boolean, dark: boolean) => {
  const lower = name.toLowerCase()
  const find = (key: keyof Maps, text: string) => (!dark && maps.light[key][text]) || maps.dark[key][text]
  if (folder) return find('folders', lower) || icons.folder
  const byName = find('names', lower)
  if (byName) return byName
  const parts = lower.split('.')
  for (let i = 1; i < parts.length; i++) {
    const byExtension = find('extensions', parts.slice(i).join('.'))
    if (byExtension) return byExtension
  }
  return icons.file
}

/** A file's or folder's icon, web's own (Material Icon Theme; scripts/build-file-icons.mjs). */
export default memo(function FileIcon({ name, folder = false, size = 18 }: { name: string; folder?: boolean; size?: number }) {
  return <SvgXml xml={svgs[iconOf(name, folder, useIsDark())] ?? svgs[icons.file]!} width={size} height={size} />
})
