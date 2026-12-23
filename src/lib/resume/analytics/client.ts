/** Browser side of resume-builder analytics. Sends categories only, never anything typed into the form. */
import { getSessionId, sendEvent } from '@/lib/analytics/events'
import type { BuilderEventName, Source } from './schema'

const OFF_KEY = 'nj_stats_off'
const SOURCE_KEY = 'nj_rb_source'

export function analyticsOptedOut(): boolean {
  try {
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return true
    return window.localStorage.getItem(OFF_KEY) === '1'
  } catch {
    return false
  }
}

export function setAnalyticsOptOut(off: boolean) {
  try {
    if (off) window.localStorage.setItem(OFF_KEY, '1')
    else window.localStorage.removeItem(OFF_KEY)
  } catch { /* storage blocked */ }
}

export function newCreationId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16))
}

/** Where this visit came from, as a category plus a host name. Never a full address or query string. */
export function classifySource(referrer: string, search: string, ownHost: string): { source: Source; sourceHost: string } {
  const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 80)
  const campaign = new URLSearchParams(search).get('utm_source')
  if (campaign && clean(campaign)) return { source: 'campaign', sourceHost: clean(campaign) }
  let host = ''
  try { host = new URL(referrer).hostname.toLowerCase() } catch { /* no referrer */ }
  if (!host) return { source: 'direct', sourceHost: '' }
  if (host === ownHost) return { source: 'internal', sourceHost: '' }
  const sourceHost = clean(host)
  if (/(^|\.)(google|bing|yahoo|duckduckgo|yandex|ecosia)\./.test(host)) return { source: 'search', sourceHost }
  if (/(facebook|instagram|linkedin|whatsapp|twitter|youtube|telegram|reddit)\.|(^|\.)(t\.co|x\.com|wa\.me|t\.me|lnkd\.in)$/.test(host)) {
    return { source: 'social', sourceHost }
  }
  return { source: 'referral', sourceHost }
}

function visitSource() {
  try {
    const stored = window.sessionStorage.getItem(SOURCE_KEY)
    if (stored) return JSON.parse(stored) as ReturnType<typeof classifySource>
  } catch { /* ignore */ }
  const found = classifySource(document.referrer, window.location.search, window.location.hostname)
  try { window.sessionStorage.setItem(SOURCE_KEY, JSON.stringify(found)) } catch { /* ignore */ }
  return found
}

export interface BuilderContext {
  template?: string
  colour?: string
  education?: string | null
  candidate?: string
}

export function trackBuilder(event: BuilderEventName, creationId: string | null, context: BuilderContext = {}) {
  if (typeof window === 'undefined' || analyticsOptedOut()) return
  const visit = event === 'resume_builder_visit'
  sendEvent({ event, sid: getSessionId(), cid: creationId, ...context, ...(visit ? visitSource() : {}) })
}
