/** Saving a resume to an account: what is stored, and how input is cleaned. Pure, shared by browser and server. */
import {
  EDUCATION_LEVELS, emptyEducation, emptyExperience, emptyProject, emptyResume, isEducationBlank, isExperienceBlank,
  newId, type EducationLevel, type ResumeData,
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
  for (const key of ['fullName', 'targetRole', 'industry', 'email', 'phone', 'location'] as const) data[key] = text(src[key])
  for (const key of ['objective', 'skills', 'certifications', 'languages', 'awards', 'interests'] as const) data[key] = text(src[key], LONG)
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

/** Highest qualification on the resume, as a category. */
export function highestEducation(data: ResumeData): string | null {
  const order = EDUCATION_LEVELS.map(l => l.value as string)
  const found = data.education.filter(r => !isEducationBlank(r)).map(r => order.indexOf(r.level)).filter(i => i >= 0)
  return found.length ? order[Math.max(...found)] : null
}

export const candidateType = (data: ResumeData) => (data.experience.some(r => !isExperienceBlank(r)) ? 'experienced' : 'fresher')
