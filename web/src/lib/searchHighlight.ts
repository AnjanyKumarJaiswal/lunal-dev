/*
 * Marking a thread search's words where they show: in a result's title and
 * snippet (as ranges to render), and in the conversation a result opens (with
 * the CSS Custom Highlight API, so React's text nodes stay as they are).
 */

/** Where each word appears in `text`, case aside: [start, end) ranges, sorted and merged. */
export const wordRanges = (text: string, words: string[]): [number, number][] => {
  const lower = text.toLowerCase()
  const ranges: [number, number][] = []
  for (const word of words) {
    if (!word) continue
    for (let at = lower.indexOf(word); at !== -1; at = lower.indexOf(word, at + word.length)) ranges.push([at, at + word.length])
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const range of ranges) {
    const last = merged.at(-1)
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([...range])
  }
  return merged
}

const HIGHLIGHT = 'thread-search'

/** Marks every word in the text under `root` (styled by ::highlight(thread-search)). Returns how many it marked. */
export const highlightWords = (root: Element, words: string[]) => {
  if (typeof CSS === 'undefined' || !('highlights' in CSS) || typeof Highlight === 'undefined') return 0
  const marks: Range[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const [start, end] of wordRanges(node.nodeValue ?? '', words)) {
      const range = new Range()
      range.setStart(node, start)
      range.setEnd(node, end)
      marks.push(range)
    }
  }
  CSS.highlights.set(HIGHLIGHT, new Highlight(...marks))
  return marks.length
}

export const clearWordHighlights = () => {
  if (typeof CSS !== 'undefined' && 'highlights' in CSS) CSS.highlights.delete(HIGHLIGHT)
}
