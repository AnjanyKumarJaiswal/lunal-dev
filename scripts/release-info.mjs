import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const webPackages = ['web', '.', 'core', 'daemon', 'shared']

export function releaseNotes(changelog, product, version) {
  const prefix = `## ${product} ${version} - `
  const lines = changelog.split(/\r?\n/)
  const headings = lines.flatMap((line, index) =>
    line.startsWith(prefix) && /^\d{4}-\d{2}-\d{2}$/.test(line.slice(prefix.length).trimEnd()) ? [index] : [],
  )
  if (headings.length !== 1) throw new Error(`Expected one CHANGELOG.md section for ${product} ${version}.`)
  const start = headings[0] + 1
  const end = lines.findIndex((line, index) => index >= start && line.startsWith('## '))
  const notes = lines
    .slice(start, end === -1 ? undefined : end)
    .join('\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^(?:[ \t]*\n)+/, '')
    .trimEnd()
  if (!notes) {
    throw new Error(`Add release notes to the CHANGELOG.md section for ${product} ${version}.`)
  }
  return notes
}

export function releaseInfo(product, read = (path) => readFileSync(path, 'utf8')) {
  if (product !== 'web' && product !== 'cli') throw new Error('Expected a web or cli release.')
  const packages = product === 'web' ? webPackages : ['cli']
  const versions = packages.map((directory) => {
    const file = directory === '.' ? 'package.json' : `${directory}/package.json`
    return [file, JSON.parse(read(file)).version]
  })
  const version = versions[0][1]
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(?:-[\da-z-]+(?:\.[\da-z-]+)*)?$/i.test(version)) {
    throw new Error(`Invalid release version in ${versions[0][0]}.`)
  }
  for (const [file, actual] of versions) {
    if (actual !== version) throw new Error(`${file} must use ${version} to match ${versions[0][0]} (found ${actual}).`)
  }
  return { version, notes: releaseNotes(read('CHANGELOG.md'), product, version) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , product, notesFile] = process.argv
    const { version, notes } = releaseInfo(product)
    if (notesFile) writeFileSync(notesFile, `${notes}\n`)
    console.log(version)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
