/** A4 pagination and page-filling decisions. Pure so they can be unit tested. */
export interface MeasuredBlock {
  key: string
  height: number
  /** Smaller pieces used only when the block is taller than a whole page. */
  parts?: { key: string; height: number }[]
}

export function paginate(blocks: MeasuredBlock[], capacity: number, firstCapacity = capacity): string[][] {
  const pages: string[][] = [[]]
  let used = 0
  const place = (key: string, height: number) => {
    const first = pages.length === 1
    const room = first ? firstCapacity : capacity
    // A header can shorten page 1, so a tall block may need to start on page 2.
    const skipShortFirst = first && firstCapacity < capacity && height <= capacity
    if (used + height > room && (pages[pages.length - 1].length || skipShortFirst)) {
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

/** Largest first. Short resumes grow a little; slightly long ones tighten a little. */
export const SCALES = [1.2, 1.15, 1.1, 1.05, 1, 0.95]
/** Below this share of the page at the largest size, use the roomier layout. */
const SPARSE = 0.75
/** Most extra space added after one section, in CSS px. */
const MAX_GAP = { standard: 30, roomy: 100, sparse: 140 }
/** How far down the page extra line and row spacing may push a short resume. */
const AIR_TARGET = 0.86

export interface Measurement {
  main: MeasuredBlock[]
  side: MeasuredBlock[]
  /** Usable column height on page 1 and on later pages. */
  first: number
  capacity: number
}

export interface Layout {
  scale: number
  roomy: boolean
  /** 0 to 1: extra line, row and header spacing for short resumes. */
  air: number
  /** Share of page 1's main column in use, for one-page resumes. */
  fill: number
  gapMain: number
  gapSide: number
  main: string[][]
  side: string[][]
}

const total = (blocks: MeasuredBlock[]) => blocks.reduce((sum, b) => sum + b.height, 0)

export function chooseLayout(measure: (scale: number, roomy: boolean, air: number) => Measurement): Layout {
  const attempt = (scale: number, roomy: boolean, air = 0) => {
    const m = measure(scale, roomy, air)
    const main = paginate(m.main, m.capacity, m.first)
    const side = m.side.length ? paginate(m.side, m.capacity, m.first) : [[]]
    return { m, scale, roomy, air, main, side, onePage: main.length === 1 && side.length === 1 }
  }
  const firstFit = (roomy: boolean) => {
    for (const scale of SCALES) {
      const found = attempt(scale, roomy)
      if (found.onePage) return found
    }
    return null
  }

  let best = firstFit(false)
  if (!best) {
    const { main, side } = attempt(1, false)
    return { scale: 1, roomy: false, air: 0, fill: 1, gapMain: 0, gapSide: 0, main, side }
  }
  if (best.scale === SCALES[0] && total(best.m.main) / best.m.first < SPARSE) {
    best = firstFit(true) ?? best
  }
  if (best.roomy) {
    const fullest = attempt(best.scale, true, 1)
    const low = total(best.m.main) / best.m.first
    const high = total(fullest.m.main) / fullest.m.first
    const air = high > low ? Math.max(0, Math.min(1, (AIR_TARGET - low) / (high - low))) : 0
    const aired = attempt(best.scale, true, Math.floor(air * 20) / 20)
    if (aired.onePage) best = aired
  }

  const gap = (blocks: MeasuredBlock[], room: number) => {
    // With only one or two sections, each gap may be a little larger.
    const max = !best.roomy ? MAX_GAP.standard : blocks.length <= 2 ? MAX_GAP.sparse : MAX_GAP.roomy
    return blocks.length ? Math.max(0, Math.min(max, Math.floor((room - total(blocks)) / blocks.length))) : 0
  }

  const gapMain = gap(best.m.main, best.m.first)
  return {
    scale: best.scale, roomy: best.roomy, air: best.air,
    fill: (total(best.m.main) + gapMain * best.m.main.length) / best.m.first,
    gapMain, gapSide: gap(best.m.side, best.m.first),
    main: best.main, side: best.side,
  }
}
