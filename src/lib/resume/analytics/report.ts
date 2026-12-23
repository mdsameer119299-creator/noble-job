/** Shape of public.resume_builder_report(), date-range handling and CSV export. Pure. */
export type Bucket = 'day' | 'week' | 'month'
export interface Count { key: string; count: number }
export interface DesignCount { key: string; downloaded: number; selected: number }
export interface Report {
  totals: Record<
    'visitors' | 'started' | 'education' | 'previewed' | 'completed' | 'downloads' | 'convertedVisitors' |
    'saveAccepted' | 'saveDeclined' | 'experienceAdded' | 'experienceSkipped' | 'photoAdded' | 'photoSkipped', number>
  trend: { bucket: string; visitors: number; started: number; completed: number; downloads: number }[]
  templates: DesignCount[]
  colours: DesignCount[]
  education: Count[]
  candidateTypes: Count[]
  devices: Count[]
  sources: Count[]
  referrers: Count[]
  places: { country: string; region: string | null; visitors: number }[]
  savedResumes: number
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const valid = (s: string | null) => !!s && DAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s)

/** Validate ?from&to&bucket. Defaults to the last 30 days (India time). At most two years. */
export function parseRange(params: URLSearchParams, now = new Date()): { from: string; to: string; bucket: Bucket } | null {
  const day = (d: Date) => new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10)
  const to = params.get('to') ?? day(now)
  const from = params.get('from') ?? day(new Date(now.getTime() - 29 * 86_400_000))
  const bucket = (params.get('bucket') ?? 'day') as Bucket
  if (!valid(from) || !valid(to) || !['day', 'week', 'month'].includes(bucket)) return null
  const span = (Date.parse(to) - Date.parse(from)) / 86_400_000
  return span >= 0 && span <= 731 ? { from, to, bucket } : null
}

/** Visitors who completed a resume, as a percentage of all visitors. */
export const conversionRate = (t: Report['totals']) => (t.visitors ? Math.round((t.convertedVisitors / t.visitors) * 1000) / 10 : 0)

/** Quote a cell, and neutralise anything a spreadsheet would run as a formula. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const csv = (rows: unknown[][]) => rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'

export const trendCsv = (r: Report) =>
  csv([['period_start', 'unique_visitors', 'resumes_started', 'resumes_completed', 'pdf_downloads'],
    ...r.trend.map(t => [t.bucket, t.visitors, t.started, t.completed, t.downloads])])

export function breakdownCsv(r: Report, range: { from: string; to: string }): string {
  const rows: unknown[][] = [['section', 'item', 'measure', 'value'], ['range', `${range.from} to ${range.to}`, '', '']]
  for (const [k, v] of Object.entries(r.totals)) rows.push(['totals', k, 'count', v])
  rows.push(['totals', 'conversion_rate', 'percent', conversionRate(r.totals)], ['totals', 'saved_resumes_now', 'count', r.savedResumes])
  for (const [section, list] of [['template', r.templates], ['colour', r.colours]] as const) {
    for (const d of list) rows.push([section, d.key, 'downloaded', d.downloaded], [section, d.key, 'selected', d.selected])
  }
  for (const [section, list] of [['education', r.education], ['candidate_type', r.candidateTypes], ['device', r.devices],
    ['source', r.sources], ['referrer', r.referrers]] as const) {
    for (const c of list) rows.push([section, c.key, 'count', c.count])
  }
  for (const p of r.places) rows.push(['place', p.region ? `${p.country}-${p.region}` : p.country, 'visitors', p.visitors])
  return csv(rows)
}
