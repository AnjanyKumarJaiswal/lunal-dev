// File icons for the phone, the same as web's (Material Icon Theme): writes
// src/components/tasks/fileIcons.json from what web's scripts/file-icons.mjs made.
// Run after updating material-icon-theme: node scripts/build-file-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../../web/public/file-icons/', import.meta.url)
const map = JSON.parse(readFileSync(new URL('map.json', dir), 'utf8'))
const pick = ({ fileNames, fileExtensions }) => ({ names: fileNames, extensions: fileExtensions })
const out = { file: map.file, ...pick(map), light: pick(map.light), svgs: {} }
const used = new Set([map.file, ...[out, out.light].flatMap((m) => [...Object.values(m.names), ...Object.values(m.extensions)])])
for (const icon of [...used].sort()) out.svgs[icon] = readFileSync(new URL(`${icon}.svg`, dir), 'utf8').trim()
writeFileSync(new URL('../src/components/tasks/fileIcons.json', import.meta.url), JSON.stringify(out))
console.log(`file icons: ${used.size}`)
