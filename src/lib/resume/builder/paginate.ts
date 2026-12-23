/** Greedy A4 pagination over measured blocks. Pure so it can be unit tested. */
export interface MeasuredBlock {
  key: string
  height: number
  /** Smaller pieces used only when the block is taller than a whole page. */
  parts?: { key: string; height: number }[]
}

export function paginate(blocks: MeasuredBlock[], capacity: number, firstCapacity = capacity): string[][] {
  const pages: string[][] = [[]]
  let used = 0
  const room = () => (pages.length === 1 ? firstCapacity : capacity)
  const place = (key: string, height: number) => {
    if (used + height > room() && pages[pages.length - 1].length) {
      pages.push([])
      used = 0
    }
    pages[pages.length - 1].push(key)
    used += height
  }
  for (const block of blocks) {
    if (block.height > capacity && block.parts?.length) block.parts.forEach(p => place(p.key, p.height))
    else place(block.key, block.height)
  }
  return pages
}
