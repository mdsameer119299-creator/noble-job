/** Turns the form data into what appears on the resume. Pure; invents nothing. */
import {
  EDUCATION_FIELDS, EDUCATION_LEVELS, FIXED_QUALIFICATION, isEducationBlank, isExperienceBlank,
  type EducationRecord, type ExperienceRecord, type ResumeData,
} from './model'

const t = (s: string) => s.trim()

export function splitList(value: string): string[] {
  const seen = new Set<string>()
  return value.split(/[,;\n•]/).map(t).filter(item => {
    const key = item.toLowerCase()
    if (!item || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function splitLines(value: string): string[] {
  return value.split(/\n|•/).map(line => t(line).replace(/^[-*]\s*/, '')).filter(Boolean)
}

const rank = (r: EducationRecord) => EDUCATION_LEVELS.findIndex(l => l.value === r.level)

/** Highest qualification first; newer year first within a level. */
export function orderedEducation(data: ResumeData): EducationRecord[] {
  return data.education
    .filter(r => r.level && !isEducationBlank(r))
    .sort((a, b) => rank(b) - rank(a) || Number(b.year || 0) - Number(a.year || 0))
}

export interface EducationView { id: string; title: string; place: string; meta: string; note: string }

export function educationView(r: EducationRecord, currentYear = new Date().getFullYear()): EducationView {
  const base = FIXED_QUALIFICATION[r.level] ?? t(r.level === 'diploma' ? r.course : r.degree)
  const extra = t(r.level === 'senior' ? r.stream : r.specialisation)
  const title = extra && !base.toLowerCase().includes(extra.toLowerCase()) ? `${base} — ${extra}` : base
  const place = [r.schoolName, r.institute, r.college, r.university, r.board, r.awardingBody].map(t).filter(Boolean).join(', ')
  const year = t(r.year) && Number(r.year) > currentYear ? `Expected ${t(r.year)}` : t(r.year)
  const score = t(r.score)
  const scoreText = score && /^\d+(\.\d+)?$/.test(score)
    ? (Number(score) <= 10 ? `CGPA ${score}` : `${score}%`)
    : score
  return {
    id: r.id, title, place,
    meta: [year, scoreText].filter(Boolean).join('  |  '),
    note: r.level === 'doctorate' && t(r.thesis) ? `Thesis: ${t(r.thesis)}` : '',
  }
}

export function experienceDates(r: ExperienceRecord): string {
  const end = r.current ? 'Present' : t(r.end)
  const start = t(r.start)
  if (start && end) return `${start} – ${end}`
  if (r.duration.trim()) return r.duration.trim()
  if (start) return `From ${start}`
  return r.current ? 'Current role' : end
}

export const filledExperience = (data: ResumeData) => data.experience.filter(r => !isExperienceBlank(r))
export const filledProjects = (data: ResumeData) => data.projects.filter(p => t(p.name) || t(p.details))

export const summaryHeading = (data: ResumeData) =>
  filledExperience(data).length ? 'Professional Summary' : 'Career Objective'

const DETAIL_LABELS: Record<string, string> = {
  schoolName: 'School', board: 'Board', institute: 'Institute', awardingBody: 'Awarding body',
  college: 'College', university: 'University', year: 'Passing year', score: 'Result', thesis: 'Thesis',
}

/** Labelled lines for the roomier layout. Values already in the title are left out. */
export function educationDetails(r: EducationRecord, currentYear = new Date().getFullYear()): [string, string][] {
  if (!r.level) return []
  return EDUCATION_FIELDS[r.level].flatMap(({ key }): [string, string][] => {
    const value = t(r[key])
    if (!value || !DETAIL_LABELS[key]) return []
    if (key === 'year') return [[Number(value) > currentYear ? 'Expected year' : r.level === 'doctorate' ? 'Completion year' : 'Passing year', value]]
    if (key === 'score' && /^\d+(\.\d+)?$/.test(value)) {
      return [Number(value) <= 10 ? ['CGPA', value] : ['Percentage', `${value}%`]]
    }
    if (key === 'college' && r.level === 'postgraduation') return [['College / University', value]]
    return [[DETAIL_LABELS[key], value]]
  })
}

/**
 * Split very long text at sentence or word boundaries so no single piece can be
 * taller than a page (which would clip it).
 */
export function chunkText(text: string, max = 900): string[] {
  const chunks: string[] = []
  let rest = t(text)
  while (rest.length > max) {
    const window = rest.slice(0, max + 1)
    const sentence = Math.max(window.lastIndexOf('. '), window.lastIndexOf('! '), window.lastIndexOf('? '), window.lastIndexOf('\n'))
    const word = window.lastIndexOf(' ')
    const cut = sentence > max / 2 ? sentence + 1 : word > max / 2 ? word : max
    chunks.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest) chunks.push(rest)
  return chunks
}
