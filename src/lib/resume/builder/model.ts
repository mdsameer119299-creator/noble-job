/**
 * Resume builder data model. Pure (no React) so it can be unit tested.
 * Nothing here is persisted or sent anywhere.
 */

export type EducationLevel = '' | 'secondary' | 'senior' | 'diploma' | 'graduation' | 'postgraduation' | 'doctorate'

export type EducationKey =
  | 'schoolName' | 'board' | 'stream' | 'course' | 'specialisation' | 'institute' | 'awardingBody'
  | 'degree' | 'college' | 'university' | 'year' | 'score' | 'thesis'

export type EducationRecord = { id: string; level: EducationLevel } & Record<EducationKey, string>

export interface EducationField {
  key: EducationKey
  label: string
  required?: boolean
  placeholder: string
}

export const EDUCATION_LEVELS: { value: Exclude<EducationLevel, ''>; label: string }[] = [
  { value: 'secondary', label: '10th / Secondary' },
  { value: 'senior', label: '12th / Senior Secondary' },
  { value: 'diploma', label: 'Diploma / ITI' },
  { value: 'graduation', label: 'Graduation' },
  { value: 'postgraduation', label: 'Post Graduation' },
  { value: 'doctorate', label: 'Doctorate' },
]

/** Qualification shown read-only for school levels. */
export const FIXED_QUALIFICATION: Partial<Record<EducationLevel, string>> = {
  secondary: 'Class X',
  senior: 'Class XII',
}

const year: EducationField = { key: 'year', label: 'Passing year', placeholder: 'e.g. 2024' }
const score: EducationField = { key: 'score', label: 'Percentage / CGPA', placeholder: 'e.g. 72% or 7.8 CGPA' }
const school: EducationField[] = [
  { key: 'schoolName', label: 'School name', placeholder: 'e.g. Government Senior Secondary School' },
  { key: 'board', label: 'Board name', required: true, placeholder: 'e.g. CBSE, ICSE, UP Board' },
  { ...year, required: true },
  score,
]

export const EDUCATION_FIELDS: Record<Exclude<EducationLevel, ''>, EducationField[]> = {
  secondary: school,
  senior: [...school, { key: 'stream', label: 'Stream', placeholder: 'e.g. Science, Commerce, Arts' }],
  diploma: [
    { key: 'course', label: 'Course / Qualification', required: true, placeholder: 'e.g. ITI Electrician, Diploma in Civil' },
    { key: 'specialisation', label: 'Specialisation', placeholder: 'e.g. Electrical' },
    { key: 'institute', label: 'Institute', placeholder: 'e.g. Government ITI, Lucknow' },
    { key: 'awardingBody', label: 'Awarding body', placeholder: 'e.g. NCVT, State Board of Technical Education' },
    year, score,
  ],
  graduation: [
    { key: 'degree', label: 'Degree', required: true, placeholder: 'e.g. B.A., B.Com, B.Sc., B.Tech' },
    { key: 'specialisation', label: 'Specialisation / Major', placeholder: 'e.g. Accounting' },
    { key: 'college', label: 'College', placeholder: 'College name' },
    { key: 'university', label: 'University', placeholder: 'e.g. University of Delhi' },
    year, score,
  ],
  postgraduation: [
    { key: 'degree', label: 'Degree', required: true, placeholder: 'e.g. MBA, M.A., M.Com, M.Tech' },
    { key: 'specialisation', label: 'Specialisation', placeholder: 'e.g. Marketing' },
    { key: 'college', label: 'College / University', placeholder: 'College or university name' },
    year, score,
  ],
  doctorate: [
    { key: 'degree', label: 'Ph.D. / Doctorate qualification', required: true, placeholder: 'e.g. Ph.D. in Economics' },
    { key: 'specialisation', label: 'Research specialisation', placeholder: 'e.g. Development economics' },
    { key: 'university', label: 'University / Institution', placeholder: 'University or institution name' },
    { key: 'year', label: 'Completion year', placeholder: 'e.g. 2023' },
    { key: 'thesis', label: 'Thesis / research title', placeholder: 'Title of your thesis' },
  ],
}

export interface ExperienceRecord {
  id: string
  title: string
  company: string
  start: string
  end: string
  current: boolean
  /** Typed length, used when dates are not known. */
  duration: string
  responsibilities: string
  achievements: string
}

export interface ProjectRecord { id: string; name: string; details: string }

export interface ResumeData {
  fullName: string
  targetRole: string
  /** Optional; mentioned in the summary only when typed. */
  industry: string
  email: string
  phone: string
  location: string
  objective: string
  education: EducationRecord[]
  experience: ExperienceRecord[]
  projects: ProjectRecord[]
  skills: string
  certifications: string
  languages: string
  awards: string
  interests: string
  /** Opt-in declaration and signature lines; off unless the candidate asks. */
  declaration: boolean
}

let counter = 0
export function newId(prefix: string): string {
  counter += 1
  return `${prefix}-${counter}`
}

const BLANK_EDUCATION: Record<EducationKey, string> = {
  schoolName: '', board: '', stream: '', course: '', specialisation: '', institute: '', awardingBody: '',
  degree: '', college: '', university: '', year: '', score: '', thesis: '',
}

export function emptyEducation(id = newId('edu')): EducationRecord {
  return { id, level: '', ...BLANK_EDUCATION }
}
export function emptyExperience(id = newId('exp')): ExperienceRecord {
  return { id, title: '', company: '', start: '', end: '', current: false, duration: '', responsibilities: '', achievements: '' }
}
export function emptyProject(id = newId('prj')): ProjectRecord {
  return { id, name: '', details: '' }
}
export function emptyResume(): ResumeData {
  return {
    fullName: '', targetRole: '', industry: '', email: '', phone: '', location: '', objective: '',
    education: [emptyEducation('edu-first')], experience: [], projects: [],
    skills: '', certifications: '', languages: '', awards: '', interests: '', declaration: false,
  }
}

/**
 * Change one record's qualification level. Level-specific values are cleared so
 * nothing from the old level leaks onto the resume; year and score carry over
 * when the new level has those fields.
 */
export function changeLevel(record: EducationRecord, level: EducationLevel): EducationRecord {
  if (record.level === level) return record
  const next: EducationRecord = { id: record.id, level, ...BLANK_EDUCATION }
  if (!level) return next
  for (const field of EDUCATION_FIELDS[level]) {
    if (field.key === 'year' || field.key === 'score') next[field.key] = record[field.key]
  }
  return next
}

export const isEducationBlank = (r: EducationRecord) =>
  !r.level && (Object.keys(BLANK_EDUCATION) as EducationKey[]).every(k => !r[k].trim())

export const isExperienceBlank = (r: ExperienceRecord) =>
  [r.title, r.company, r.start, r.end, r.duration, r.responsibilities, r.achievements].every(v => !v.trim())

/** Errors keyed by field id (`fullName`, `<recordId>.board`, …). */
export function validateResume(data: ResumeData, currentYear = new Date().getFullYear()): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!data.fullName.trim()) errors.fullName = 'Enter your full name.'
  if (!data.targetRole.trim()) errors.targetRole = 'Enter the job role you want.'
  const email = data.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Check the email address, or leave it blank.'

  // Untouched extra rows are ignored, but at least one qualification is needed.
  const filled = data.education.filter(r => !isEducationBlank(r))
  const toCheck = filled.length ? filled : data.education.slice(0, 1)
  if (!toCheck.length) errors.education = 'Add at least one qualification.'

  for (const record of toCheck) {
    if (!record.level) {
      errors[`${record.id}.level`] = 'Select the education level.'
      continue
    }
    for (const field of EDUCATION_FIELDS[record.level]) {
      const value = record[field.key].trim()
      if (field.required && !value) {
        errors[`${record.id}.${field.key}`] = `${field.label} is required.`
      } else if (field.key === 'year' && value) {
        if (!/^\d{4}$/.test(value) || Number(value) < 1950 || Number(value) > currentYear + 6) {
          errors[`${record.id}.year`] = 'Enter a 4-digit year, e.g. 2024.'
        }
      }
    }
  }
  return errors
}
