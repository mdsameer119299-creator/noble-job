'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  educationView, experienceDates, filledExperience, filledProjects, orderedEducation,
  splitLines, splitList, summaryHeading, summaryText,
} from '@/lib/resume/builder/content'
import type { ResumeData } from '@/lib/resume/builder/model'
import { paginate, type MeasuredBlock } from '@/lib/resume/builder/paginate'
import './resume-document.css'

export type TemplateKey = 'two-column' | 'single-column'

/** A block is never split across pages unless it is taller than one page. */
interface Block { key: string; node: ReactNode; parts?: { key: string; node: ReactNode }[] }

interface Entry { key: string; head?: ReactNode; lines: ReactNode[] }

function section(id: string, title: string, entries: Entry[]): Block[] {
  return entries.map((entry, i) => {
    const heading = i === 0 ? <h3 className="rb-h">{title}</h3> : null
    const whole = (
      <div className="rb-block">{heading}{entry.head}{entry.lines}</div>
    )
    const pieces = entry.lines.length > 1
      ? entry.lines.map((line, n) => ({
          key: `${id}-${entry.key}-${n}`,
          node: <div className="rb-part">{n === 0 && heading}{n === 0 && entry.head}{line}</div>,
        }))
      : undefined
    return { key: `${id}-${entry.key}`, node: whole, parts: pieces }
  })
}

const bullet = (text: string, key: string) => <p key={key} className="rb-li">{text}</p>
const para = (text: string) => <p key="p" className="rb-p">{text}</p>

function listSection(id: string, title: string, items: string[], inline = false): Block[] {
  if (!items.length) return []
  const lines = inline ? [para(items.join(', '))] : items.map((item, i) => bullet(item, `${i}`))
  return section(id, title, [{ key: 'all', lines }])
}

export function buildBlocks(data: ResumeData, template: TemplateKey): { main: Block[]; side: Block[] } {
  const two = template === 'two-column'
  const name = data.fullName.trim()
  const contacts = [data.phone, data.email, data.location].map(v => v.trim()).filter(Boolean)

  const header: Block = {
    key: 'header',
    node: (
      <header className="rb-header">
        <h1 className="rb-name">{name}</h1>
        <p className="rb-role">{data.targetRole.trim()}</p>
        {!two && contacts.length > 0 && <p className="rb-contact">{contacts.join('  |  ')}</p>}
      </header>
    ),
  }

  const summary = summaryText(data)
  const summaryBlocks = summary ? section('summary', summaryHeading(data), [{ key: 'all', lines: [para(summary)] }]) : []

  const education = section('education', 'Education', orderedEducation(data).map(r => {
    const v = educationView(r)
    return {
      key: v.id,
      head: <p className="rb-title">{v.title}</p>,
      lines: [v.place, v.meta, v.note].filter(Boolean).map((line, i) => <p key={i} className="rb-meta">{line}</p>),
    }
  }))

  const experience = section('experience', 'Work Experience', filledExperience(data).map(r => {
    const meta = [r.company.trim(), experienceDates(r)].filter(Boolean).join('  |  ')
    const duties = splitLines(r.responsibilities)
    const wins = splitLines(r.achievements)
    return {
      key: r.id,
      head: <>{r.title.trim() && <p className="rb-title">{r.title.trim()}</p>}{meta && <p className="rb-meta">{meta}</p>}</>,
      lines: [
        ...duties.map((d, i) => bullet(d, `d${i}`)),
        ...wins.map((w, i) => (
          <div key={`w${i}`}>{i === 0 && <p className="rb-sub">Achievements</p>}<p className="rb-li">{w}</p></div>
        )),
      ],
    }
  }))

  const projects = section('projects', 'Projects', filledProjects(data).map(p => ({
    key: p.id,
    head: p.name.trim() ? <p className="rb-title">{p.name.trim()}</p> : null,
    lines: splitLines(p.details).map((d, i) => bullet(d, `${i}`)),
  })))

  const skills = listSection('skills', 'Skills', splitList(data.skills), !two)
  const certifications = listSection('certifications', 'Certifications', splitLines(data.certifications))
  const languages = listSection('languages', 'Languages', splitList(data.languages), !two)
  const awards = listSection('awards', 'Awards and Achievements', splitLines(data.awards))
  const interests = listSection('interests', 'Interests', splitList(data.interests), true)

  if (two) {
    const contact = listSection('contact', 'Contact', contacts)
    return {
      main: [header, ...summaryBlocks, ...experience, ...education, ...projects, ...awards],
      side: [...contact, ...skills, ...certifications, ...languages, ...interests],
    }
  }
  return {
    main: [header, ...summaryBlocks, ...skills, ...experience, ...education, ...projects,
      ...certifications, ...awards, ...languages, ...interests],
    side: [],
  }
}

/** Largest first. Short resumes grow a little; slightly long ones tighten a little. */
const SCALES = [1.3, 1.24, 1.18, 1.12, 1.06, 1, 0.95]
const PX_PER_MM = 96 / 25.4
export const PAGE_PADDING_MM = 14
/** Usable page height, with a few px spare for print rounding. */
const CAPACITY = (297 - PAGE_PADDING_MM * 2) * PX_PER_MM - 6

interface Layout { scale: number; gap: number; main: string[][]; side: string[][] }

function measure(column: HTMLElement | null, blocks: Block[]): MeasuredBlock[] {
  if (!column) return []
  const heightOf = (key: string) =>
    column.querySelector<HTMLElement>(`[data-key="${key}"]`)?.getBoundingClientRect().height ?? 0
  return blocks.map(b => ({ key: b.key, height: heightOf(b.key), parts: b.parts?.map(p => ({ key: p.key, height: heightOf(p.key) })) }))
}

function computeLayout(root: HTMLElement, main: Block[], side: Block[]): Layout {
  const mainColumn = root.querySelector<HTMLElement>('.rb-main')
  const sideColumn = root.querySelector<HTMLElement>('.rb-side')
  const at = (scale: number): Layout & { used: number } => {
    root.style.setProperty('--rb-scale', String(scale))
    const m = measure(mainColumn, main)
    const s = measure(sideColumn, side)
    return {
      scale, gap: 0,
      main: paginate(m, CAPACITY),
      side: side.length ? paginate(s, CAPACITY) : [[]],
      used: m.reduce((sum, b) => sum + b.height, 0),
    }
  }
  for (const scale of SCALES) {
    const layout = at(scale)
    if (layout.main.length === 1 && layout.side.length === 1) {
      // Share a little of any spare height between sections; never enough to look stretched.
      const spare = CAPACITY - layout.used
      const gap = Math.max(0, Math.min(spare / Math.max(main.length, 1), 34))
      return { ...layout, gap: Math.floor(gap) }
    }
  }
  return at(1)
}

/** Renders only those blocks (or split parts) listed for one column of one page. */
function Column({ blocks, keys }: { blocks: Block[]; keys: string[] }) {
  const lookup = new Map<string, ReactNode>()
  blocks.forEach(b => { lookup.set(b.key, b.node); b.parts?.forEach(p => lookup.set(p.key, p.node)) })
  return <>{keys.map(key => <div key={key} data-key={key}>{lookup.get(key)}</div>)}</>
}

export function ResumeDocument({ data, template, onPageCount }: {
  data: ResumeData; template: TemplateKey; onPageCount?: (pages: number) => void
}) {
  const { main, side } = buildBlocks(data, template)
  const measureRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout | null>(null)
  const [zoom, setZoom] = useState(1)

  useLayoutEffect(() => {
    let cancelled = false
    const run = () => {
      if (cancelled || !measureRef.current) return
      const blocks = buildBlocks(data, template)
      setLayout(computeLayout(measureRef.current, blocks.main, blocks.side))
    }
    run()
    void document.fonts?.ready.then(run)
    return () => { cancelled = true }
  }, [data, template])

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

  const pageCount = layout ? Math.max(layout.main.length, layout.side.length) : 0
  useEffect(() => { if (pageCount) onPageCount?.(pageCount) }, [pageCount, onPageCount])

  const vars = { '--rb-scale': layout?.scale ?? 1, '--rb-gap': `${layout?.gap ?? 0}px` } as CSSProperties
  const pages = layout && Array.from({ length: pageCount }, (_, i) => (
    <div key={i} className={`rb-page rb-${template}`} style={vars}>
      {template === 'two-column' && <aside className="rb-side"><Column blocks={side} keys={layout.side[i] ?? []} /></aside>}
      <div className="rb-main"><Column blocks={main} keys={layout.main[i] ?? []} /></div>
    </div>
  ))

  const everything = (blocks: Block[]) => (
    <>
      {blocks.map(b => <div key={b.key} data-key={b.key}>{b.node}</div>)}
      {blocks.flatMap(b => b.parts ?? []).map(p => <div key={p.key} data-key={p.key}>{p.node}</div>)}
    </>
  )

  return (
    <div ref={viewportRef} aria-label="Resume preview">
      {/* Off-screen copy used only to measure block heights. */}
      <div className="rb-measure" aria-hidden="true">
        <div ref={measureRef} className={`rb-page rb-${template}`}>
          {template === 'two-column' && <aside className="rb-side">{everything(side)}</aside>}
          <div className="rb-main">{everything(main)}</div>
        </div>
      </div>
      <div className="rb-screen" style={{ zoom }}>{pages}</div>
      {/* Print copy lives directly under <body> so nothing else takes up paper. */}
      {typeof document !== 'undefined' && createPortal(<div className="rb-print-root">{pages}</div>, document.body)}
    </div>
  )
}
