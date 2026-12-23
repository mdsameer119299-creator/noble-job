/** Turns resume data into the measurable blocks of each design. */
import type { ReactNode } from 'react'
import {
  Award, BadgeCheck, Briefcase, FolderOpen, GraduationCap, Heart, Languages, Mail, MapPin,
  PenLine, Phone, User, Wrench, type LucideIcon,
} from 'lucide-react'
import {
  chunkText, educationDetails, educationView, experienceDates, filledExperience, filledProjects,
  orderedEducation, splitLines, splitList, summaryHeading,
} from '@/lib/resume/builder/content'
import { summaryText } from '@/lib/resume/builder/summary'
import { resumeOrder } from '@/lib/resume/builder/generate'
import type { ResumeData } from '@/lib/resume/builder/model'
import type { Photo, TemplateKey } from '@/lib/resume/builder/templates'

/** A block is never split across pages unless it is taller than one page. */
export interface Block {
  key: string
  node: ReactNode
  parts?: { key: string; node: ReactNode }[]
  /** Sits at the foot of the last page. */
  pin?: boolean
}

export interface Blocks { band: ReactNode; main: Block[]; side: Block[] }

interface Entry { key: string; head?: ReactNode; lines: ReactNode[] }

const ICONS: Record<string, LucideIcon> = {
  summary: User, experience: Briefcase, education: GraduationCap, projects: FolderOpen,
  certifications: BadgeCheck, awards: Award, skills: Wrench, languages: Languages,
  interests: Heart, contact: Phone, declaration: PenLine,
}

function builder(template: TemplateKey) {
  const icons = template === 'modern' || template === 'creative'

  function section(id: string, title: string, entries: Entry[], timeline = false): Block[] {
    const Icon = ICONS[id]
    return entries.map((entry, i) => {
      const heading = i === 0 ? (
        <h3 className="rb-h">
          {icons && <span className="rb-ico" aria-hidden="true"><Icon size="1em" /></span>}
          <span>{title}</span>
        </h3>
      ) : null
      const wrap = (content: ReactNode) => (timeline ? <div className="rb-tl">{content}</div> : content)
      return {
        key: `${id}-${entry.key}`,
        node: <div className="rb-block">{heading}{wrap(<>{entry.head}{entry.lines}</>)}</div>,
        parts: entry.lines.length > 1
          ? entry.lines.map((line, n) => ({
              key: `${id}-${entry.key}-${n}`,
              node: <div className={n ? 'rb-part rb-more' : 'rb-part'}>{n === 0 && heading}{wrap(<>{n === 0 && entry.head}{line}</>)}</div>,
            }))
          : undefined,
      }
    })
  }

  return { section }
}

const paragraphs = (text: string) => chunkText(text).map((chunk, i) => <p key={i} className="rb-p">{chunk}</p>)

/** Bulleted lines; an unusually long line continues without a second bullet. */
const bullets = (items: string[], prefix: string) =>
  items.flatMap((item, i) => chunkText(item).map((chunk, n) => (
    <p key={`${prefix}${i}-${n}`} className={n ? 'rb-li rb-cont' : 'rb-li'}>{chunk}</p>
  )))

/** Longest word that fits the name column at full size, per design. */
const NAME_FITS: Record<TemplateKey, number> = { executive: 13, modern: 8, corporate: 22, creative: 15 }

function groups<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
}

export function buildBlocks(
  data: ResumeData, template: TemplateKey, options: { roomy: boolean; photo: Photo | null },
): Blocks {
  const { section } = builder(template)
  const { roomy } = options
  const name = data.fullName.trim()
  const role = data.targetRole.trim()

  const photo = options.photo && template !== 'corporate' ? (
    <div className={`rb-photo rb-photo-${options.photo.shape}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={options.photo.src} alt={`Photograph of ${name}`} style={{
        objectPosition: `50% ${options.photo.focus}%`,
        transform: `scale(${options.photo.zoom})`,
        transformOrigin: `50% ${options.photo.focus}%`,
      }} />
    </div>
  ) : null

  const contactItems = ([[Phone, data.phone], [Mail, data.email], [MapPin, data.location]] as [LucideIcon, string][])
    .map(([Icon, value]) => [Icon, value.trim()] as const)
    .filter(([, value]) => value)

  const list = (id: string, title: string, items: string[], style: 'bullets' | 'chips' | 'inline'): Block[] => {
    if (!items.length) return []
    const lines = style === 'bullets'
      ? bullets(items, id)
      : groups(items, style === 'chips' ? 8 : 14).map((group, i, all) => style === 'chips'
        ? <div key={i} className="rb-chips">{group.map((item, n) => <span key={n} className="rb-chip">{item}</span>)}</div>
        : <p key={i} className="rb-p">{group.join(', ')}{i < all.length - 1 ? ',' : ''}</p>)
    return section(id, title, [{ key: 'all', lines }])
  }

  const summary = summaryText(data)
  const summaryBlocks = summary ? section('summary', summaryHeading(data), [{ key: 'all', lines: paragraphs(summary) }]) : []

  const timeline = template === 'modern'
  const education = section('education', 'Education', orderedEducation(data).map(r => {
    const view = educationView(r)
    const lines = roomy
      ? educationDetails(r).map(([label, value]) => (
          <p key={label} className="rb-detail"><span className="rb-k">{label}</span><span>{value}</span></p>
        ))
      : [view.place, view.meta, view.note].filter(Boolean).map((line, i) => <p key={i} className="rb-meta">{line}</p>)
    return { key: view.id, head: <p className="rb-title">{view.title}</p>, lines }
  }), timeline)

  const experience = section('experience', 'Work Experience', resumeOrder(filledExperience(data)).map(r => {
    const meta = [r.company.trim(), experienceDates(r)].filter(Boolean).join('  |  ')
    const wins = bullets(splitLines(r.achievements), 'w')
    return {
      key: r.id,
      head: <>{r.title.trim() && <p className="rb-title">{r.title.trim()}</p>}{meta && <p className="rb-meta">{meta}</p>}</>,
      lines: [
        ...bullets(splitLines(r.responsibilities), 'd'),
        ...wins.map((line, i) => <div key={`a${i}`}>{i === 0 && <p className="rb-sub">Achievements</p>}{line}</div>),
      ],
    }
  }), timeline)

  const projects = section('projects', 'Projects', filledProjects(data).map(p => ({
    key: p.id,
    head: p.name.trim() ? <p className="rb-title">{p.name.trim()}</p> : null,
    lines: bullets(splitLines(p.details), 'p'),
  })))

  const skillItems = splitList(data.skills)
  // On a short two-column resume, skills move into the main column to balance the page.
  const skillsInMain = roomy && template !== 'corporate'
  const mainSkills = skillsInMain ? list('skills', 'Skills', skillItems, 'chips') : []
  const languageItems = splitList(data.languages)
  const interestItems = splitList(data.interests)
  const certifications = list('certifications', 'Certifications', splitLines(data.certifications), 'bullets')
  const awards = list('awards', 'Awards and Achievements', splitLines(data.awards), 'bullets')

  const declaration: Block[] = data.declaration ? section('declaration', 'Declaration', [{
    key: 'all',
    lines: [
      <div key="d">
        <p className="rb-p">I hereby declare that the information given above is true to the best of my knowledge.</p>
        <div className="rb-sign">
          <div><p>Place:</p><p>Date:</p></div>
          <div className="rb-signature"><p>Signature</p><p>{name}</p></div>
        </div>
      </div>,
    ],
  }]).map(block => ({ ...block, pin: true })) : []

  // Shrink the name when a single long word would otherwise break in the middle.
  const longest = Math.max(1, ...name.split(/\s+/).map(word => word.length))
  const nameSize = Math.min(1, Math.max(0.45, NAME_FITS[template] / longest))

  const identity = (extra?: ReactNode) => (
    <header className="rb-header">
      <h1 className="rb-name"><span style={{ display: 'block', fontSize: `${nameSize}em` }}>{name}</span></h1>
      <p className="rb-role">{role}</p>
      {extra}
    </header>
  )

  const contactBlock: Block[] = contactItems.length
    ? section('contact', 'Contact', [{
        key: 'all',
        lines: [
          <div key="c">{contactItems.map(([Icon, value]) => (
            <p key={value} className="rb-contact-line"><Icon size="1em" aria-hidden="true" /><span>{value}</span></p>
          ))}</div>,
        ],
      }])
    : []

  switch (template) {
    case 'executive':
      return {
        band: null,
        main: [{ key: 'header', node: identity() }, ...summaryBlocks, ...experience, ...education, ...mainSkills, ...projects, ...awards, ...declaration],
        side: [
          ...(photo ? [{ key: 'photo', node: <div className="rb-block">{photo}</div> }] : []),
          ...contactBlock,
          ...(skillsInMain ? [] : list('skills', 'Skills', skillItems, 'bullets')),
          ...certifications,
          ...list('languages', 'Languages', languageItems, 'bullets'),
          ...list('interests', 'Interests', interestItems, 'inline'),
        ],
      }
    case 'modern':
      return {
        band: null,
        main: [...summaryBlocks, ...experience, ...education, ...mainSkills, ...projects, ...certifications, ...awards, ...declaration],
        side: [
          { key: 'header', node: <div className="rb-block">{photo}{identity()}</div> },
          ...contactBlock,
          ...(skillsInMain ? [] : list('skills', 'Skills', skillItems, 'bullets')),
          ...list('languages', 'Languages', languageItems, 'bullets'),
          ...list('interests', 'Interests', interestItems, 'inline'),
        ],
      }
    case 'creative':
      return {
        band: <div className="rb-band">{identity()}{photo}</div>,
        main: [...summaryBlocks, ...experience, ...education, ...mainSkills, ...projects, ...declaration],
        side: [
          ...contactBlock,
          ...(skillsInMain ? [] : list('skills', 'Skills', skillItems, 'chips')),
          ...certifications,
          ...awards,
          ...list('languages', 'Languages', languageItems, 'chips'),
          ...list('interests', 'Interests', interestItems, 'inline'),
        ],
      }
    default: {
      const contacts = contactItems.map(([, value]) => value).join('  |  ')
      return {
        band: null,
        main: [
          { key: 'header', node: identity(contacts ? <p className="rb-contact">{contacts}</p> : null) },
          ...summaryBlocks,
          ...list('skills', 'Skills', skillItems, 'inline'),
          ...experience, ...education, ...projects, ...certifications, ...awards,
          ...list('languages', 'Languages', languageItems, 'inline'),
          ...list('interests', 'Interests', interestItems, 'inline'),
          ...declaration,
        ],
        side: [],
      }
    }
  }
}
