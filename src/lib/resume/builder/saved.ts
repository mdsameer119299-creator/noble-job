/** Saving a resume to an account: what is stored, and how input is cleaned. Pure, shared by browser and server. */
import {
  EDUCATION_LEVELS, EDUCATION_RANK, MAX_DETAILS, emptyDetail, emptyEducation, emptyEntry, emptyExperience, emptyProject, emptyResume, isEducationBlank,
  isExperienceBlank, newId, type EducationLevel, type ResumeData,
} from './model'
import { TEMPLATES, type TemplateKey } from './templates'
import { THEMES } from './themes'

/** Change this when the consent wording below changes; it is stored with every saved copy. */
export const CONSENT_VERSION = 'resume-save-2026-12'
export const CONSENT_QUESTION =
  'Would you like to securely save a copy of your resume with Noble Job so you can access and update it later?'
export const CONSENT_STATEMENT =
  'I am 18 or older, and I agree that Noble Job may store the details on this resume (not my photo) in my account so I can ' +
  'open, edit and download it later. Authorised Noble Job administrators can view saved resumes. I can delete them or ' +
  'withdraw this consent at any time from My Resume. Copies not changed for 24 months are deleted.'

export const MAX_SAVED = 5

const SHORT = 200
const LONG = 3000

/** Copy only known fields, as strings of bounded length. Anything else (including a photo) is dropped. */
export function sanitizeResume(input: unknown): ResumeData | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const src = input as Record<string, unknown>
  const text = (v: unknown, max = SHORT) => (typeof v === 'string' ? v.slice(0, max) : '')
  const rows = (v: unknown, max: number) =>
    (Array.isArray(v) ? v.slice(0, max) : []).filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
  const fill = <T extends object>(blank: T, row: Record<string, unknown>, long: string[] = []): T => {
    const out = { ...blank } as Record<string, unknown>
    for (const key of Object.keys(out)) {
      if (key === 'id') continue
      out[key] = typeof out[key] === 'boolean' ? row[key] === true : text(row[key], long.includes(key) ? LONG : SHORT)
    }
    return out as T
  }
  const levels = new Set<string>(EDUCATION_LEVELS.map(l => l.value))

  const data = emptyResume()
  for (const key of ['fullName', 'targetRole', 'industry', 'email', 'phone', 'location', 'careerLevel',
    'employmentPreference', 'workPreference', 'state', 'pincode', 'fatherName', 'motherName', 'dateOfBirth', 'gender',
    'maritalStatus', 'nationality', 'drivingLicence', 'passport'] as const) data[key] = text(src[key])
  for (const key of ['address', 'permanentAddress'] as const) data[key] = text(src[key], 500)
  data.otherDetails = rows(src.otherDetails, MAX_DETAILS).map(r => fill(emptyDetail(newId('det')), r))
  for (const key of ['summary', 'objective', 'skills', 'certifications', 'languages', 'awards', 'interests', 'achievements',
    'memberships', 'publications', 'references'] as const) data[key] = text(src[key], LONG)
  data.profile = src.profile === 'fresher' || src.profile === 'experienced' ? src.profile : ''
  data.otherRoles = (Array.isArray(src.otherRoles) ? src.otherRoles : []).map(v => text(v)).filter(Boolean).slice(0, 5)
  data.showPreferences = src.showPreferences !== false
  data.groupSkills = src.groupSkills === true
  data.declaration = src.declaration === true
  // Fresh ids, so loaded records never collide with ones added afterwards.
  data.education = rows(src.education, 10).map(r => {
    const record = fill(emptyEducation(newId('edu')), r)
    record.level = (levels.has(record.level) ? record.level : '') as EducationLevel
    return record
  })
  if (!data.education.length) data.education = [emptyEducation(newId('edu'))]
  data.experience = rows(src.experience, 15).map(r => fill(emptyExperience(newId('exp')), r, ['responsibilities', 'achievements']))
  data.projects = rows(src.projects, 15).map(r => fill(emptyProject(newId('prj')), r, ['details']))
  for (const key of ['internships', 'training', 'volunteering'] as const) {
    data[key] = rows(src[key], 10).map(r => fill(emptyEntry(newId('ent')), r, ['details']))
  }
  // Older copies kept the professional summary in the objective field.
  if (src.summary === undefined && data.objective && data.experience.some(r => !isExperienceBlank(r))) {
    data.summary = data.objective
    data.objective = ''
  }
  return data
}

export function parseDesign(input: { template?: unknown; colour?: unknown }): { template: TemplateKey; colour: string | null } | null {
  const template = TEMPLATES.find(t => t.key === input.template)?.key
  if (!template) return null
  const c = input.colour
  if (c === null || c === undefined) return { template, colour: null }
  if (typeof c === 'string' && (/^#[0-9a-f]{6}$/i.test(c) || THEMES.some(t => t.id === c))) return { template, colour: c.toLowerCase() }
  return null
}

/** The statistics table accepts six categories; newer levels are counted under the nearest one. */
const ANALYTICS_LEVEL: Partial<Record<EducationLevel, string>> = {
  secondary: 'secondary', senior: 'senior', diploma: 'diploma', iti: 'diploma', undergraduate: 'graduation',
  graduation: 'graduation', postgraduation: 'postgraduation', masters: 'postgraduation', doctorate: 'doctorate',
}
export const ANALYTICS_LEVELS = [...new Set(Object.values(ANALYTICS_LEVEL))]
export const analyticsLevel = (level: EducationLevel): string | null => ANALYTICS_LEVEL[level] ?? null

/** Highest qualification on the resume, as a category. */
export function highestEducation(data: ResumeData): string | null {
  const rank = (level: EducationLevel) => (level ? EDUCATION_RANK.indexOf(level) : -1)
  const [top] = data.education
    .filter(r => !isEducationBlank(r) && analyticsLevel(r.level))
    .sort((a, b) => rank(b.level) - rank(a.level))
  return top ? analyticsLevel(top.level) : null
}

export const candidateType = (data: ResumeData) => (data.experience.some(r => !isExperienceBlank(r)) ? 'experienced' : 'fresher')
