/**
 * Resume builder data model. Pure (no React) so it can be unit tested.
 * Nothing here is persisted or sent anywhere.
 */
import { parseDate } from './duration'

export type EducationLevel =
  | '' | 'secondary' | 'senior' | 'diploma' | 'iti' | 'undergraduate' | 'graduation' | 'postgraduation'
  | 'masters' | 'doctorate' | 'certification' | 'other'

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
  { value: 'senior', label: '12th / Higher Secondary' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'iti', label: 'ITI' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'graduation', label: 'Graduate' },
  { value: 'postgraduation', label: 'Postgraduate' },
  { value: 'masters', label: 'Master’s Degree' },
  { value: 'doctorate', label: 'PhD / Doctorate' },
  { value: 'certification', label: 'Professional Certification' },
  { value: 'other', label: 'Other' },
]

/** Lowest to highest, so a short certificate never prints above a degree. */
export const EDUCATION_RANK: Exclude<EducationLevel, ''>[] = [
  'other', 'certification', 'secondary', 'senior', 'iti', 'diploma', 'undergraduate', 'graduation', 'postgraduation', 'masters', 'doctorate',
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

const vocational = (hint: string): EducationField[] => [
  { key: 'course', label: 'Course / Qualification', required: true, placeholder: hint },
  { key: 'specialisation', label: 'Specialisation / Trade', placeholder: 'e.g. Electrical' },
  { key: 'institute', label: 'Institute', placeholder: 'e.g. Government ITI, Lucknow' },
  { key: 'awardingBody', label: 'Board / Awarding body', placeholder: 'e.g. NCVT, State Board of Technical Education' },
  year, score,
]
const degree = (hint: string): EducationField[] => [
  { key: 'degree', label: 'Degree', required: true, placeholder: hint },
  { key: 'specialisation', label: 'Specialisation / Major', placeholder: 'e.g. Accounting' },
  { key: 'college', label: 'College / Institution', placeholder: 'College name' },
  { key: 'university', label: 'University', placeholder: 'e.g. University of Delhi' },
  year, score,
]

export const EDUCATION_FIELDS: Record<Exclude<EducationLevel, ''>, EducationField[]> = {
  secondary: school,
  senior: [
    { key: 'course', label: 'Qualification name', placeholder: 'Class XII' },
    ...school,
    { key: 'stream', label: 'Stream', placeholder: 'e.g. Science, Commerce, Arts' },
  ],
  diploma: vocational('e.g. Diploma in Civil Engineering'),
  iti: vocational('e.g. ITI Electrician'),
  undergraduate: degree('e.g. B.A., B.Com, B.Sc., BCA, B.Tech'),
  graduation: degree('e.g. B.A., B.Com, B.Sc., B.Tech'),
  masters: degree('e.g. M.A., M.Sc., M.Com, MBA, MCA, M.Tech'),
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
  certification: [
    { key: 'course', label: 'Certification name', required: true, placeholder: 'e.g. Chartered Accountant, CCC (NIELIT)' },
    { key: 'institute', label: 'Issuing body', placeholder: 'e.g. ICAI, NIELIT' },
    year, score,
  ],
  other: [
    { key: 'course', label: 'Qualification name', required: true, placeholder: 'Name of your qualification' },
    { key: 'institute', label: 'Institution', placeholder: 'Institution name' },
    { key: 'board', label: 'Board / University', placeholder: 'Board or university' },
    year, score,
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
  industry: string
  employmentType: string
  department: string
  seniority: string
}

/** Internships, training and volunteer work share one shape. */
export interface EntryRecord { id: string; title: string; organisation: string; period: string; details: string }

export type Profile = '' | 'fresher' | 'experienced'

/** A personal detail the candidate names themselves. */
export interface DetailRecord { id: string; label: string; value: string }

export const GENDERS = ['Male', 'Female', 'Transgender', 'Other']
export const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed']
export const MAX_DETAILS = 8

export interface ProjectRecord { id: string; name: string; details: string }

export interface ResumeData {
  fullName: string
  targetRole: string
  /** Optional; mentioned in the summary only when typed. */
  industry: string
  email: string
  phone: string
  location: string
  /* Address and other personal details: all optional, printed only when filled. */
  address: string
  state: string
  pincode: string
  /** Only when it differs from the address above. */
  permanentAddress: string
  fatherName: string
  motherName: string
  /** yyyy-mm-dd, as given by a date box. */
  dateOfBirth: string
  gender: string
  maritalStatus: string
  nationality: string
  drivingLicence: string
  passport: string
  otherDetails: DetailRecord[]
  /** "I am a fresher" or "I have work experience"; blank is inferred from the work entries. */
  profile: Profile
  careerLevel: string
  employmentPreference: string
  workPreference: string
  /** Other job titles the candidate would also take. */
  otherRoles: string[]
  /** Print other roles and preferences under the name. */
  showPreferences: boolean
  /** Professional summary (experienced). */
  summary: string
  /** Career objective (freshers). */
  objective: string
  education: EducationRecord[]
  experience: ExperienceRecord[]
  projects: ProjectRecord[]
  internships: EntryRecord[]
  training: EntryRecord[]
  volunteering: EntryRecord[]
  skills: string
  /** Show skills under Technical and Soft headings. */
  groupSkills: boolean
  certifications: string
  languages: string
  awards: string
  interests: string
  achievements: string
  memberships: string
  publications: string
  references: string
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
  return {
    id, title: '', company: '', start: '', end: '', current: false, duration: '', responsibilities: '', achievements: '',
    industry: '', employmentType: '', department: '', seniority: '',
  }
}
export function emptyProject(id = newId('prj')): ProjectRecord {
  return { id, name: '', details: '' }
}
export function emptyEntry(id = newId('ent')): EntryRecord {
  return { id, title: '', organisation: '', period: '', details: '' }
}
export function emptyDetail(id = newId('det')): DetailRecord {
  return { id, label: '', value: '' }
}
export function emptyResume(): ResumeData {
  return {
    fullName: '', targetRole: '', industry: '', email: '', phone: '', location: '',
    address: '', state: '', pincode: '', permanentAddress: '', fatherName: '', motherName: '', dateOfBirth: '', gender: '',
    maritalStatus: '', nationality: '', drivingLicence: '', passport: '', otherDetails: [],
    profile: '', careerLevel: '', employmentPreference: '', workPreference: '', otherRoles: [], showPreferences: true,
    summary: '', objective: '',
    education: [emptyEducation('edu-first')], experience: [], projects: [], internships: [], training: [], volunteering: [],
    skills: '', groupSkills: false, certifications: '', languages: '', awards: '', interests: '',
    achievements: '', memberships: '', publications: '', references: '', declaration: false,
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

/** A suggested achievement with a blank the candidate has not filled in yet. */
export const hasBlank = (text: string) => /_{3}/.test(text)
const BLANK_MESSAGE = 'Fill in each blank (___) with your own figure or detail, or delete that line.'

/** Errors keyed by field id (`fullName`, `<recordId>.board`, …). */
export function validateResume(data: ResumeData, currentYear = new Date().getFullYear()): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!data.fullName.trim()) errors.fullName = 'Enter your full name.'
  if (!data.targetRole.trim()) errors.targetRole = 'Enter the job role you want.'
  const email = data.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Check the email address, or leave it blank.'
  const phone = data.phone.trim()
  if (phone && !/^\+?[\d\s().\/,-]{6,30}$/.test(phone)) errors.phone = 'Use digits only, e.g. 98765 43210, or leave it blank.'

  const born = data.dateOfBirth.trim()
  if (born && !(/^\d{4}-\d{2}-\d{2}$/.test(born) && Number(born.slice(0, 4)) >= 1930 && Number(born.slice(0, 4)) < currentYear)) {
    errors.dateOfBirth = 'Check the date of birth, or leave it blank.'
  }
  const pin = data.pincode.trim()
  if (pin && !/^[A-Za-z0-9 -]{3,10}$/.test(pin)) errors.pincode = 'Check the PIN code, or leave it blank.'

  const jobs = data.experience.filter(r => !isExperienceBlank(r))
  if (data.profile === 'experienced' && !jobs.length) {
    errors.experience = 'Add at least one job, or choose “I am a Fresher”.'
  }
  for (const job of jobs) {
    const start = parseDate(job.start)
    const end = parseDate(job.end)
    if (!job.current && start && end && end.index < start.index) errors[`${job.id}.end`] = 'The end date is before the start date.'
    if (hasBlank(job.achievements)) errors[`${job.id}.achievements`] = BLANK_MESSAGE
  }
  if (hasBlank(data.achievements)) errors.achievements = BLANK_MESSAGE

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
