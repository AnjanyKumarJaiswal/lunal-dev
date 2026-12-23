import { changeStyle } from './gitStatus'

/** A changed file: its path and git's letter for the side it's on. */
export type Changed = { path: string; code: string }
export type ChangesView = { tree: boolean; sort: 'name' | 'path' | 'status' }
export type ChangeRow = ({ kind: 'file'; depth: number } & Changed) | { kind: 'folder'; path: string; name: string; depth: number }

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const STATUS_ORDER = 'UADRM?'

export const sortChanges = (files: Changed[], sort: ChangesView['sort']) =>
  [...files].sort((a, b) =>
    sort === 'name'
      ? nameOf(a.path).localeCompare(nameOf(b.path)) || a.path.localeCompare(b.path)
      : sort === 'status'
        ? STATUS_ORDER.indexOf(changeStyle(a.code).label) - STATUS_ORDER.indexOf(changeStyle(b.code).label) || a.path.localeCompare(b.path)
        : a.path.localeCompare(b.path),
  )

/** The files as tree rows: folders (inside the repo's own) before files, open unless collapsed. As web's. */
export const treeRows = (files: Changed[], folder: string, collapsed: ReadonlySet<string>): ChangeRow[] => {
  type Node = { folders: Map<string, Node>; files: Changed[] }
  const root: Node = { folders: new Map(), files: [] }
  for (const file of files) {
    const inside = folder ? file.path.slice(folder.length + 1) : file.path
    let node = root
    for (const part of inside.split('/').slice(0, -1)) {
      if (!node.folders.has(part)) node.folders.set(part, { folders: new Map(), files: [] })
      node = node.folders.get(part)!
    }
    node.files.push(file)
  }
  const rows: ChangeRow[] = []
  const walk = (node: Node, prefix: string, depth: number) => {
    for (const [name, child] of [...node.folders].sort(([a], [b]) => a.localeCompare(b))) {
      // A chain of single folders shows as one row ("src/lib").
      let label = name
      let inner = child
      let path = prefix ? `${prefix}/${name}` : name
      while (inner.folders.size === 1 && !inner.files.length) {
        const [next, nextNode] = [...inner.folders][0]!
        label = `${label}/${next}`
        path = `${path}/${next}`
        inner = nextNode
      }
      rows.push({ kind: 'folder', path, name: label, depth })
      if (!collapsed.has(path)) walk(inner, path, depth + 1)
    }
    for (const file of node.files) rows.push({ kind: 'file', ...file, depth })
  }
  walk(root, '', 0)
  return rows
}
