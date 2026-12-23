/** Turns the form data into what appears on the resume. Pure; invents nothing. */
import {
  EDUCATION_FIELDS, EDUCATION_RANK, FIXED_QUALIFICATION, isEducationBlank, isExperienceBlank,
  type EducationRecord, type EntryRecord, type ExperienceRecord, type ResumeData,
} from './model'
import { SOFT_SKILLS } from './options'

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

const rank = (r: EducationRecord) => (r.level ? EDUCATION_RANK.indexOf(r.level) : -1)

const COURSE_LEVELS = ['diploma', 'iti', 'certification', 'other']

/** Highest qualification first; newer year first within a level. */
export function orderedEducation(data: ResumeData): EducationRecord[] {
  return data.education
    .filter(r => r.level && !isEducationBlank(r))
    .sort((a, b) => rank(b) - rank(a) || Number(b.year || 0) - Number(a.year || 0))
}

export interface EducationView { id: string; title: string; place: string; meta: string; note: string }

export function educationView(r: EducationRecord, currentYear = new Date().getFullYear()): EducationView {
  const fixed = FIXED_QUALIFICATION[r.level]
  const base = fixed ? (r.level === 'senior' && t(r.course)) || fixed : t(COURSE_LEVELS.includes(r.level) ? r.course : r.degree)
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

export const filledEntries = (list: EntryRecord[]) =>
  list.filter(e => [e.title, e.organisation, e.period, e.details].some(v => t(v)))

/** Freshers lead with a career objective, experienced candidates with a professional summary. */
export const primaryKind = (data: ResumeData): 'summary' | 'objective' =>
  data.profile === 'fresher' ? 'objective'
    : data.profile === 'experienced' || filledExperience(data).length ? 'summary' : 'objective'

export const summaryHeading = (data: ResumeData) =>
  primaryKind(data) === 'summary' ? 'Professional Summary' : 'Career Objective'

export function experienceMeta(r: ExperienceRecord): string {
  const level = t(r.seniority)
  return [
    t(r.company),
    t(r.industry) && `Industry: ${t(r.industry)}`,
    t(r.department),
    t(r.employmentType),
    // Not repeated when the job title already says it.
    level && !t(r.title).toLowerCase().includes(level.toLowerCase()) ? `Level: ${level}` : '',
    experienceDates(r),
  ].filter(Boolean).join('  |  ')
}

/** Other target roles and preferences, printed unless the candidate hides them. */
export function headerPreferences(data: ResumeData): string {
  if (!data.showPreferences) return ''
  const also = data.otherRoles.map(t).filter(Boolean)
  return [
    also.length ? `Also open to: ${also.join(', ')}` : '',
    t(data.industry) && `Industry: ${t(data.industry)}`,
    t(data.careerLevel) && `Career level: ${t(data.careerLevel)}`,
    t(data.employmentPreference),
    t(data.workPreference),
  ].filter(Boolean).join('  |  ')
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "1998-08-05" reads as "5 August 1998". Anything else is printed as typed. */
function longDate(value: string): string {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) ?? []
  return MONTH_NAMES[Number(month) - 1] ? `${Number(day)} ${MONTH_NAMES[Number(month) - 1]} ${year}` : value
}

/** An address typed over several lines, as one line. */
const oneLine = (value: string) => value.split('\n').map(line => t(line).replace(/,+$/, '')).filter(Boolean).join(', ')

function fullAddress(data: ResumeData): string {
  const typed = oneLine(data.address)
  // The city is already in the contact line, so it alone does not make an address.
  if (!typed && !t(data.state) && !t(data.pincode)) return ''
  const parts = [typed]
  for (const part of [t(data.location), t(data.state)]) {
    if (part && !parts.join(', ').toLowerCase().includes(part.toLowerCase())) parts.push(part)
  }
  const line = parts.filter(Boolean).join(', ')
  return t(data.pincode) ? [line, t(data.pincode)].filter(Boolean).join(' - ') : line
}

/** Labelled lines for the Personal Details section; only what the candidate filled in. */
export function personalDetails(data: ResumeData): [string, string][] {
  const address = fullAddress(data)
  const permanent = oneLine(data.permanentAddress)
  const rows: [string, string][] = [
    ['Father’s Name', data.fatherName],
    ['Mother’s Name', data.motherName],
    ['Date of Birth', longDate(t(data.dateOfBirth))],
    ['Gender', data.gender],
    ['Marital Status', data.maritalStatus],
    ['Nationality', data.nationality],
    ['Driving Licence', data.drivingLicence],
    ['Passport', data.passport],
    ...data.otherDetails.filter(d => t(d.label)).map((d): [string, string] => [t(d.label), d.value]),
    [permanent ? 'Current Address' : 'Address', address],
    ['Permanent Address', permanent],
  ]
  return rows.map(([label, value]): [string, string] => [label, t(value)]).filter(([, value]) => value)
}

const SOFT = new Set(SOFT_SKILLS.map(s => s.toLowerCase()))

export function groupSkills(value: string): [string, string[]][] {
  const items = splitList(value)
  const soft = items.filter(i => SOFT.has(i.replace(/\s*\([^()]*\)$/, '').toLowerCase()))
  const technical = items.filter(i => !soft.includes(i))
  return ([['Technical Skills', technical], ['Soft Skills', soft]] as [string, string[]][]).filter(([, list]) => list.length)
}

const DETAIL_LABELS: Record<string, string> = {
  schoolName: 'School', board: 'Board', institute: 'Institute', awardingBody: 'Awarding body',
  college: 'College', university: 'University', year: 'Passing year', score: 'Result', thesis: 'Thesis',
}

/** Labelled lines for the roomier layout. Values already in the title are left out. */
export function educationDetails(r: EducationRecord, currentYear = new Date().getFullYear()): [string, string][] {
  if (!r.level) return []
  return EDUCATION_FIELDS[r.level].flatMap(({ key }): [string, string][] => {
    const value = t(r[key])
    // A course name is already the title of the entry.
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
