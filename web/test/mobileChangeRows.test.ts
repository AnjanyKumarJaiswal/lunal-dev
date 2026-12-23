import { expect, test } from 'vitest'
import { sortChanges, treeRows } from '../../mobile/src/lib/changeRows.ts'

const files = [
  { path: 'app/src/lib/b.ts', code: 'M' },
  { path: 'app/src/lib/a.ts', code: '??' },
  { path: 'app/z.md', code: 'D' },
]

test('changes sort by path, name and status', () => {
  const by = (sort: 'name' | 'path' | 'status') => sortChanges(files, sort).map((file) => file.path.split('/').at(-1))
  expect([by('path'), by('name'), by('status')]).toEqual([
    ['a.ts', 'b.ts', 'z.md'],
    ['a.ts', 'b.ts', 'z.md'],
    ['a.ts', 'z.md', 'b.ts'],
  ])
})

test('a tree folds chains of single folders, and hides what is collapsed', () => {
  const rows = (collapsed: string[]) =>
    treeRows(sortChanges(files, 'path'), 'app', new Set(collapsed)).map((row) => (row.kind === 'folder' ? `${row.name}/` : row.path))
  expect(rows([])).toEqual(['src/lib/', 'app/src/lib/a.ts', 'app/src/lib/b.ts', 'app/z.md'])
  expect(rows(['src/lib'])).toEqual(['src/lib/', 'app/z.md'])
})
