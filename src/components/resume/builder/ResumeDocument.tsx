'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { ResumeData } from '@/lib/resume/builder/model'
import { chooseLayout, type Layout, type MeasuredBlock } from '@/lib/resume/builder/paginate'
import type { Photo, TemplateKey } from '@/lib/resume/builder/templates'
import type { Theme } from '@/lib/resume/builder/themes'
import { buildBlocks, type Block, type Blocks } from './blocks'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-sans-3/700.css'
import '@fontsource/source-serif-4/600.css'
import '@fontsource/source-serif-4/700.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import './resume-document.css'

const PX_PER_MM = 96 / 25.4
/** Usable column height inside 14mm margins, with a few px spare for print rounding. */
const CAPACITY = (297 - 28) * PX_PER_MM - 6
/** With a header band, page 1 columns get an 8mm top and 14mm bottom margin. */
const BELOW_BAND = (297 - 22) * PX_PER_MM - 6

const SIDEBAR: Record<TemplateKey, boolean> = { executive: true, modern: true, creative: true, corporate: false }

const heightIn = (root: Element, selector: string) =>
  root.querySelector<HTMLElement>(selector)?.getBoundingClientRect().height ?? 0

function measureColumn(root: HTMLElement, selector: string, blocks: Block[]): MeasuredBlock[] {
  const column = root.querySelector(selector)
  if (!column) return []
  const height = (key: string) => heightIn(column, `[data-key="${key}"]`)
  return blocks.map(b => ({ key: b.key, height: height(b.key), parts: b.parts?.map(p => ({ key: p.key, height: height(p.key) })) }))
}

/** Renders only the blocks (or split parts) listed for one column of one page. */
function Column({ blocks, keys }: { blocks: Block[]; keys: string[] }) {
  const lookup = new Map<string, { node: ReactNode; pin?: boolean }>()
  blocks.forEach(b => { lookup.set(b.key, b); b.parts?.forEach(p => lookup.set(p.key, { node: p.node, pin: b.pin })) })
  return <>{keys.map(key => (
    <div key={key} data-key={key} className={lookup.get(key)?.pin ? 'rb-pin' : undefined}>{lookup.get(key)?.node}</div>
  ))}</>
}

const everything = (blocks: Block[]) => (
  <>
    {blocks.map(b => <div key={b.key} data-key={b.key}>{b.node}</div>)}
    {blocks.flatMap(b => b.parts ?? []).map(p => <div key={p.key} data-key={p.key}>{p.node}</div>)}
  </>
)

interface Props {
  data: ResumeData
  template: TemplateKey
  theme: Theme
  photo: Photo | null
  onPageCount?: (pages: number) => void
  /** Called with true when a one-page resume still has plenty of room. */
  onSpare?: (spare: boolean) => void
  /** False for the draft preview beside the form, so only a confirmed resume can be printed. */
  printable?: boolean
  /** Draft preview only: show where the empty parts will go. Ignored when printable. */
  guide?: boolean
}

export function ResumeDocument({ data, template, theme, photo, onPageCount, onSpare, printable = true, guide = false }: Props) {
  const guided = guide && !printable
  const variants: Blocks[] = [false, true].map(roomy => buildBlocks(data, template, { roomy, photo, guide: guided }))
  const standardRef = useRef<HTMLDivElement>(null)
  const roomyRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<(Layout & { template: TemplateKey }) | null>(null)
  const [zoom, setZoom] = useState(1)

  useLayoutEffect(() => {
    let cancelled = false
    const run = () => {
      if (cancelled || !standardRef.current || !roomyRef.current) return
      const built = [false, true].map(roomy => buildBlocks(data, template, { roomy, photo, guide: guided }))
      const next = chooseLayout((scale, roomy, air) => {
        const root = (roomy ? roomyRef : standardRef).current as HTMLDivElement
        root.style.setProperty('--rb-scale', String(scale))
        root.style.setProperty('--rb-air', String(air))
        const blocks = built[roomy ? 1 : 0]
        const band = heightIn(root, '.rb-band')
        return {
          main: measureColumn(root, '.rb-main', blocks.main),
          side: measureColumn(root, '.rb-side', blocks.side),
          first: band ? BELOW_BAND - band : CAPACITY,
          capacity: CAPACITY,
        }
      })
      setLayout({ ...next, template })
    }
    run()
    // Measure again once the resume fonts have arrived.
    void document.fonts?.ready.then(run)
    document.fonts?.addEventListener('loadingdone', run)
    return () => { cancelled = true; document.fonts?.removeEventListener('loadingdone', run) }
  }, [data, template, photo, guided])

  // Fit the fixed A4 pages to the available width (phones).
  useLayoutEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const fit = () => setZoom(Math.min(1, el.clientWidth / (210 * PX_PER_MM)))
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const ready = layout?.template === template ? layout : null
  const pageCount = ready ? Math.max(ready.main.length, ready.side.length) : 0
  useEffect(() => { if (pageCount) onPageCount?.(pageCount) }, [pageCount, onPageCount])
  const spare = !!ready && pageCount === 1 && ready.fill < 0.72
  useEffect(() => { onSpare?.(spare) }, [spare, onSpare])

  const colours = {
    '--rb-dark': theme.dark, '--rb-accent': theme.accent, '--rb-ondark': theme.onDark, '--rb-tint': theme.tint,
  } as CSSProperties
  const gap = (px: number) => ({ '--rb-gap': `${px}px` }) as CSSProperties

  const shown = variants[ready?.roomy ? 1 : 0]
  const pages = ready && Array.from({ length: pageCount }, (_, i) => {
    const band = i === 0 ? shown.band : null
    const main = <div key="main" className="rb-main" style={gap(ready.gapMain)}><Column blocks={shown.main} keys={ready.main[i] ?? []} /></div>
    const side = SIDEBAR[template] &&
      <aside key="side" className="rb-side" style={gap(ready.gapSide)}><Column blocks={shown.side} keys={ready.side[i] ?? []} /></aside>
    return (
      <div key={i} data-testid="resume-page"
        className={`rb-page rb-${template}${ready.roomy ? ' rb-roomy' : ''}${band ? ' rb-banded' : ''}`}
        style={{ ...colours, '--rb-scale': ready.scale, '--rb-air': ready.air } as CSSProperties}>
        {band}
        {/* The modern design keeps the name in the sidebar, so it comes first. */}
        <div className="rb-columns">{template === 'modern' ? [side, main] : [main, side]}</div>
      </div>
    )
  })

  return (
    <div ref={viewportRef} aria-label="Resume preview">
      {/* Off-screen copies used only to measure block heights. */}
      <div className="rb-measure" aria-hidden="true">
        {variants.map((blocks, v) => (
          <div key={v} ref={v ? roomyRef : standardRef}
            className={`rb-page rb-${template}${v ? ' rb-roomy' : ''}${blocks.band ? ' rb-banded' : ''}`}>
            {blocks.band}
            <div className="rb-columns">
              <div className="rb-main">{everything(blocks.main)}</div>
              {SIDEBAR[template] && <aside className="rb-side">{everything(blocks.side)}</aside>}
            </div>
          </div>
        ))}
      </div>
      <div className="rb-screen" style={{ zoom }}>{pages}</div>
      {/* Print copy lives directly under <body> so nothing else takes up paper. */}
      {printable && typeof document !== 'undefined' && createPortal(<div className="rb-print-root">{pages}</div>, document.body)}
    </div>
  )
}
