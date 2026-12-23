/** Turns resume data into the measurable blocks of each design. */
import type { ReactNode } from 'react'
import {
  Award, BadgeCheck, BookOpen, Briefcase, Building2, FileText, FolderOpen, GraduationCap, Heart, Languages, Mail, MapPin,
  PenLine, Phone, Target, Trophy, User, UserCheck, Users, Wrench, type LucideIcon,
} from 'lucide-react'
import {
  chunkText, educationDetails, educationView, experienceMeta, filledEntries, filledExperience, filledProjects,
  groupSkills, headerPreferences, orderedEducation, personalDetails, primaryKind, splitLines, splitList,
} from '@/lib/resume/builder/content'
import { resumeGuide, type GuideBlock, type ResumeGuide } from '@/lib/resume/builder/guide'
import { objectiveText, professionalText } from '@/lib/resume/builder/summary'
import { resumeOrder } from '@/lib/resume/builder/generate'
import type { EntryRecord, ResumeData } from '@/lib/resume/builder/model'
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
  interests: Heart, contact: Phone, declaration: PenLine, objective: Target, internships: Building2, training: BookOpen,
  volunteering: Users, achievements: Trophy, memberships: UserCheck, publications: FileText, references: Users,
  personal: User, lead: User, 'experience-gap': Briefcase, 'education-gap': GraduationCap,
  'practice-gap': FolderOpen, 'skills-gap': Wrench,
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
  data: ResumeData, template: TemplateKey, options: { roomy: boolean; photo: Photo | null; guide?: boolean },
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

  type ListStyle = 'bullets' | 'chips' | 'inline'
  const listLines = (id: string, items: string[], style: ListStyle): ReactNode[] => style === 'bullets'
    ? bullets(items, id)
    : groups(items, style === 'chips' ? 8 : 14).map((group, i, all) => style === 'chips'
      ? <div key={i} className="rb-chips">{group.map((item, n) => <span key={n} className="rb-chip">{item}</span>)}</div>
      : <p key={i} className="rb-p">{group.join(', ')}{i < all.length - 1 ? ',' : ''}</p>)

  const list = (id: string, title: string, items: string[], style: ListStyle): Block[] =>
    items.length ? section(id, title, [{ key: 'all', lines: listLines(id, items, style) }]) : []

  const skillsList = (style: ListStyle): Block[] => {
    const grouped = data.groupSkills ? groupSkills(data.skills) : []
    if (grouped.length < 2) return list('skills', 'Skills', splitList(data.skills), style)
    const lines = grouped.flatMap(([label, items]) => listLines(label, items, style)
      .map((line, i) => <div key={`${label}${i}`}>{i === 0 && <p className="rb-sub">{label}</p>}{line}</div>))
    return section('skills', 'Skills', [{ key: 'all', lines }])
  }

  const text = (id: string, title: string, value: string): Block[] =>
    value ? section(id, title, [{ key: 'all', lines: paragraphs(value) }]) : []
  const lineList = (id: string, title: string, value: string) => list(id, title, splitLines(value), 'bullets')

  const fresher = primaryKind(data) === 'objective'
  const professional = text('summary', 'Professional Summary', professionalText(data))
  const objective = text('objective', 'Career Objective', objectiveText(data))
  const written = fresher ? [...objective, ...professional] : [...professional, ...objective]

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
    const meta = experienceMeta(r)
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

  const entries = (id: string, title: string, records: EntryRecord[]): Block[] => section(id, title, filledEntries(records).map(e => {
    const meta = [e.organisation.trim(), e.period.trim()].filter(Boolean).join('  |  ')
    return {
      key: e.id,
      head: <>{e.title.trim() && <p className="rb-title">{e.title.trim()}</p>}{meta && <p className="rb-meta">{meta}</p>}</>,
      lines: bullets(splitLines(e.details), 'e'),
    }
  }), timeline)
  const internships = entries('internships', 'Internships', data.internships)
  const training = entries('training', 'Training', data.training)
  const volunteering = entries('volunteering', 'Volunteer Experience', data.volunteering)

  // On a short two-column resume, skills move into the main column to balance the page.
  const skillsInMain = roomy && template !== 'corporate'
  const mainSkills = skillsInMain ? skillsList('chips') : []
  // Freshers lead with study and practical exposure; experienced candidates with their jobs.
  const core = () => fresher
    ? [...education, ...gaps.education, ...mainSkills, ...internships, ...projects, ...gaps.practice, ...training, ...experience]
    : [...experience, ...gaps.experience, ...education, ...gaps.education, ...mainSkills, ...internships, ...projects, ...training]
  const achievements = lineList('achievements', 'Achievements', data.achievements)
  const memberships = lineList('memberships', 'Professional Memberships', data.memberships)
  const publications = lineList('publications', 'Publications', data.publications)
  const references = lineList('references', 'References', data.references)
  const details = personalDetails(data)
  const personal: Block[] = details.length ? section('personal', 'Personal Details', [{
    key: 'all',
    lines: details.map(([label, value], i) => (
      <p key={`${label}${i}`} className="rb-detail rb-personal"><span className="rb-k">{label}</span><span>{value}</span></p>
    )),
  }]) : []
  const languageItems = splitList(data.languages)
  const interestItems = splitList(data.interests)
  const certifications = lineList('certifications', 'Certifications', data.certifications)
  const awards = lineList('awards', 'Awards', data.awards)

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

  // Draft preview only: mark where each part that is still empty will appear.
  const guide: ResumeGuide = options.guide ? resumeGuide(data) : {}
  const ghost = (id: string, part?: GuideBlock): Block[] =>
    part ? section(id, part[0], [{ key: 'guide', lines: [<p key="g" className="rb-p rb-ghost">{part[1]}</p>] }]) : []

  const preferences = headerPreferences(data)
  const lead = [...written, ...ghost('lead', guide.lead)]
  const gaps = {
    experience: ghost('experience-gap', guide.experience && ['Work Experience', guide.experience[1]]),
    education: ghost('education-gap', guide.education),
    practice: ghost('practice-gap', guide.practice),
    skills: ghost('skills-gap', guide.skills),
  }
  const identity = (extra?: ReactNode) => (
    <header className="rb-header">
      <h1 className="rb-name"><span className={guide.name && 'rb-ghost'} style={{ display: 'block', fontSize: `${nameSize}em` }}>{name || guide.name}</span></h1>
      <p className="rb-role"><span className={guide.role && 'rb-ghost'}>{role || guide.role}</span></p>
      {preferences && <p className="rb-prefs">{preferences}</p>}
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
    : ghost('contact', guide.contact)

  switch (template) {
    case 'executive':
      return {
        band: null,
        main: [
          { key: 'header', node: identity() }, ...lead, ...core(),
          ...volunteering, ...achievements, ...awards, ...publications, ...references, ...personal, ...declaration,
        ],
        side: [
          ...(photo ? [{ key: 'photo', node: <div className="rb-block">{photo}</div> }] : []),
          ...contactBlock,
          ...(skillsInMain ? [] : skillsList('bullets')),
          ...gaps.skills,
          ...certifications,
          ...list('languages', 'Languages', languageItems, 'bullets'),
          ...memberships,
          ...list('interests', 'Interests', interestItems, 'inline'),
        ],
      }
    case 'modern':
      return {
        band: null,
        main: [...lead, ...core(), ...certifications, ...volunteering, ...achievements, ...awards, ...publications, ...references, ...personal, ...declaration],
        side: [
          { key: 'header', node: <div className="rb-block">{photo}{identity()}</div> },
          ...contactBlock,
          ...(skillsInMain ? [] : skillsList('bullets')),
          ...gaps.skills,
          ...list('languages', 'Languages', languageItems, 'bullets'),
          ...memberships,
          ...list('interests', 'Interests', interestItems, 'inline'),
        ],
      }
    case 'creative':
      return {
        band: <div className="rb-band">{identity()}{photo}</div>,
        main: [...lead, ...core(), ...volunteering, ...achievements, ...publications, ...references, ...personal, ...declaration],
        side: [
          ...contactBlock,
          ...(skillsInMain ? [] : skillsList('chips')),
          ...gaps.skills,
          ...certifications,
          ...awards,
          ...list('languages', 'Languages', languageItems, 'chips'),
          ...memberships,
          ...list('interests', 'Interests', interestItems, 'inline'),
        ],
      }
    default: {
      const contacts = contactItems.map(([, value]) => value).join('  |  ')
      return {
        band: null,
        main: [
          { key: 'header', node: identity(contacts ? <p className="rb-contact">{contacts}</p> : null) },
          ...lead,
          ...skillsList('inline'),
          ...gaps.skills,
          ...core(), ...certifications, ...volunteering, ...achievements, ...awards, ...memberships, ...publications, ...references,
          ...list('languages', 'Languages', languageItems, 'inline'),
          ...list('interests', 'Interests', interestItems, 'inline'),
          ...personal,
          ...declaration,
        ],
        side: [],
      }
    }
  }
}
