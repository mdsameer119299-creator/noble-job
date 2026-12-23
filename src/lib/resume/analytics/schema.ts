/**
 * Resume-builder analytics: the event names and the server-side validation.
 *
 * Events are anonymous and enumerated. Anything not listed here is dropped, so names, contact details and resume text
 * cannot reach the analytics table even if a caller sends them.
 */
import { EDUCATION_LEVELS } from '@/lib/resume/builder/model'
import { TEMPLATES } from '@/lib/resume/builder/templates'
import { THEMES } from '@/lib/resume/builder/themes'

export const BUILDER_PREFIX = 'resume_builder_'

export const BuilderEvent = {
  VISIT: 'resume_builder_visit',
  STARTED: 'resume_builder_started',
  EDUCATION_COMPLETED: 'resume_builder_education_completed',
  EXPERIENCE_ADDED: 'resume_builder_experience_added',
  EXPERIENCE_SKIPPED: 'resume_builder_experience_skipped',
  TEMPLATE_SELECTED: 'resume_builder_template_selected',
  COLOUR_SELECTED: 'resume_builder_colour_selected',
  PHOTO_ADDED: 'resume_builder_photo_added',
  PHOTO_SKIPPED: 'resume_builder_photo_skipped',
  PREVIEW_GENERATED: 'resume_builder_preview_generated',
  PDF_DOWNLOADED: 'resume_builder_pdf_downloaded',
  COMPLETED: 'resume_builder_completed',
  SAVE_ACCEPTED: 'resume_builder_save_accepted',
  SAVE_DECLINED: 'resume_builder_save_declined',
} as const
export type BuilderEventName = (typeof BuilderEvent)[keyof typeof BuilderEvent]

export const SOURCES = ['direct', 'search', 'social', 'referral', 'campaign', 'internal'] as const
export type Source = (typeof SOURCES)[number]
export type Device = 'mobile' | 'tablet' | 'desktop'

const NAMES = new Set<string>(Object.values(BuilderEvent))
const TEMPLATE_KEYS = new Set<string>(TEMPLATES.map(t => t.key))
const COLOUR_KEYS = new Set<string>([...THEMES.map(t => t.id), 'custom'])
const LEVELS = new Set<string>(EDUCATION_LEVELS.map(l => l.value))
const SESSION_ID = /^[a-z0-9-]{8,64}$/i
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const HOST = /^[a-z0-9._-]{1,80}$/

export function deviceFromUserAgent(ua: string): Device {
  if (/ipad|tablet|playbook|silk|android(?!.*mobile)/i.test(ua)) return 'tablet'
  return /mobi|iphone|ipod|android|windows phone|opera mini/i.test(ua) ? 'mobile' : 'desktop'
}

export const isBot = (ua: string) => !ua || /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|curl\/|wget\//i.test(ua)

/** Country and state from the hosting edge (Vercel). City is deliberately not collected. */
export function placeFromHeaders(headers: { get(name: string): string | null }) {
  const country = headers.get('x-vercel-ip-country') ?? ''
  const region = headers.get('x-vercel-ip-country-region') ?? ''
  return {
    country: /^[A-Z]{2}$/.test(country) ? country : null,
    region: /^[A-Z0-9]{1,3}$/.test(region) ? region : null,
  }
}

export const analyticsEnvironment = () => {
  const env = process.env.VERCEL_ENV || process.env.NODE_ENV
  return env === 'production' || env === 'preview' ? env : 'development'
}

export interface BuilderRow {
  event: BuilderEventName
  session_id: string
  creation_id: string | null
  environment: string
  path: string
  device: Device
  source: Source | null
  source_host: string | null
  template: string | null
  colour: string | null
  education_level: string | null
  candidate_type: string | null
  country: string | null
  region: string | null
  dedupe_key: string
}

/** Calendar day in India, used to count a returning visitor once a day. */
export const indiaDay = (now: Date) => new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10)

const pick = (value: unknown, allowed: Set<string>) => (typeof value === 'string' && allowed.has(value) ? value : null)

/** Turn a client payload into a table row, or null when it is not a valid builder event. */
export function parseBuilderEvent(
  body: unknown,
  context: { userAgent: string; headers: { get(name: string): string | null }; environment: string; now?: Date },
): BuilderRow | null {
  if (!body || typeof body !== 'object' || isBot(context.userAgent)) return null
  const input = body as Record<string, unknown>
  if (typeof input.event !== 'string' || !NAMES.has(input.event)) return null
  const event = input.event as BuilderEventName
  const sid = typeof input.sid === 'string' && SESSION_ID.test(input.sid) ? input.sid : null
  if (!sid) return null

  const visit = event === BuilderEvent.VISIT
  const creation = typeof input.cid === 'string' && UUID.test(input.cid) ? input.cid.toLowerCase() : null
  if (!visit && !creation) return null

  const template = pick(input.template, TEMPLATE_KEYS)
  const colour = pick(input.colour, COLOUR_KEYS)
  if (event === BuilderEvent.TEMPLATE_SELECTED && !template) return null
  if (event === BuilderEvent.COLOUR_SELECTED && !colour) return null

  // Keep only what each event is about.
  const final = event === BuilderEvent.PREVIEW_GENERATED || event === BuilderEvent.PDF_DOWNLOADED || event === BuilderEvent.COMPLETED
  const experience = event === BuilderEvent.EXPERIENCE_ADDED || event === BuilderEvent.EXPERIENCE_SKIPPED
  const place = visit ? placeFromHeaders(context.headers) : { country: null, region: null }
  const source = visit && typeof input.source === 'string' && (SOURCES as readonly string[]).includes(input.source)
    ? (input.source as Source) : null
  const host = visit && typeof input.sourceHost === 'string' ? input.sourceHost.toLowerCase() : ''

  let key = `${context.environment}:${event}:`
  if (visit) key += `${sid}:${indiaDay(context.now ?? new Date())}`
  else if (event === BuilderEvent.TEMPLATE_SELECTED) key += `${creation}:${template}`
  else if (event === BuilderEvent.COLOUR_SELECTED) key += `${creation}:${colour}`
  else if (event === BuilderEvent.PDF_DOWNLOADED) key += `${creation}:${template}:${colour}`
  else key += creation

  return {
    event,
    session_id: sid,
    creation_id: creation,
    environment: context.environment,
    path: '/resume/build',
    device: deviceFromUserAgent(context.userAgent),
    source,
    source_host: HOST.test(host) ? host : null,
    template: final || event === BuilderEvent.TEMPLATE_SELECTED ? template : null,
    colour: final || event === BuilderEvent.COLOUR_SELECTED ? colour : null,
    education_level: final || event === BuilderEvent.EDUCATION_COMPLETED ? pick(input.education, LEVELS) : null,
    candidate_type: event === BuilderEvent.EXPERIENCE_ADDED ? 'experienced'
      : event === BuilderEvent.EXPERIENCE_SKIPPED ? 'fresher'
      : final && !experience ? pick(input.candidate, new Set(['fresher', 'experienced'])) : null,
    ...place,
    dedupe_key: key,
  }
}
