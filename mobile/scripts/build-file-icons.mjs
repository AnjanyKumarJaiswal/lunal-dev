// File and folder icons for the phone, the same as web's (Material Icon Theme): writes
// src/components/tasks/fileIcons.json from what web's scripts/file-icons.mjs made.
// Run after updating material-icon-theme: node scripts/build-file-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../../web/public/file-icons/', import.meta.url)
const map = JSON.parse(readFileSync(new URL('map.json', dir), 'utf8'))
const pick = ({ fileNames, fileExtensions, folderNames }) => ({ names: fileNames, extensions: fileExtensions, folders: folderNames })
const out = { file: map.file, folder: map.folder, ...pick(map), light: pick(map.light), svgs: {} }
const used = new Set([map.file, map.folder, ...[out, out.light].flatMap((m) => [m.names, m.extensions, m.folders].flatMap(Object.values))])
for (const icon of [...used].sort()) out.svgs[icon] = readFileSync(new URL(`${icon}.svg`, dir), 'utf8').trim()
writeFileSync(new URL('../src/components/tasks/fileIcons.json', import.meta.url), JSON.stringify(out))
console.log(`file icons: ${used.size}`)
