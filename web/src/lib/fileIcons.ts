import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'

/*
 * File and folder icons from Material Icon Theme, matched by name the way VS
 * Code does it. The SVGs and the name → icon map are copied into
 * public/file-icons by scripts/file-icons.mjs. Their URLs carry the theme's
 * version, so browsers keep them for good (public/_headers) and they show at
 * once after the first visit. The map loads when a task opens (preloadFileIcons).
 */

/** Material Icon Theme's version, set by vite.config.ts. */
declare const __ICONS_VERSION__: string
const V = `?v=${__ICONS_VERSION__}`

type Names = Record<string, string>
interface Maps {
  fileNames: Names
  fileExtensions: Names
  folderNames: Names
  folderNamesExpanded: Names
}
interface IconMap extends Maps {
  file: string
  folder: string
  folderExpanded: string
  /** Variants for light backgrounds. */
  light: Maps
}

let map: IconMap | null = null
let loading: Promise<IconMap> | null = null
const load = () =>
  (loading ??= fetch(`/file-icons/map.json${V}`)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then((data: IconMap) => {
      // The plain file and folder icons, shut and open: most rows use one of them.
      for (const icon of [data.file, data.folder, data.folderExpanded]) fetchIcon(url(icon))
      return (map = data)
    })
    .catch((error: unknown) => {
      loading = null
      throw error
    }))

const url = (icon: string) => `/file-icons/${icon}.svg${V}`

/** Icons already asked for, so each is fetched once. */
const fetched = new Set<string>()
/** Gets an icon into the browser's cache before it's shown (an open folder's, before it opens). */
export const fetchIcon = (src: string) => {
  if (fetched.has(src)) return
  fetched.add(src)
  new Image().src = src
}

/** Starts loading the name → icon map, so the file tree's icons show as soon as it opens. */
export const preloadFileIcons = () => void load().catch(() => {})

/** Resolves icons for names; null until the map has loaded (show nothing or a fallback meanwhile). */
export function useFileIcons() {
  const [loaded, setLoaded] = useState(map)
  const { resolvedTheme } = useTheme()
  useEffect(() => {
    if (!loaded) load().then(setLoaded, () => {})
  }, [loaded])
  if (!loaded) return null

  const light = resolvedTheme === 'light'
  const find = (key: keyof Maps, name: string) => (light && loaded.light[key]?.[name]) || loaded[key][name]

  return {
    /** A file's icon: by its exact name, else by its longest known extension (d.ts before ts). */
    file(name: string) {
      const lower = name.toLowerCase()
      const byName = find('fileNames', lower)
      if (byName) return url(byName)
      const parts = lower.split('.')
      for (let i = 1; i < parts.length; i++) {
        const byExtension = find('fileExtensions', parts.slice(i).join('.'))
        if (byExtension) return url(byExtension)
      }
      return url(loaded.file)
    },
    folder(name: string, open: boolean) {
      const lower = name.toLowerCase()
      return url(find(open ? 'folderNamesExpanded' : 'folderNames', lower) || (open ? loaded.folderExpanded : loaded.folder))
    },
  }
}
