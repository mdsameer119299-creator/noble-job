/** Total experience from what the candidate typed. Never fills in a missing date. */
import type { ExperienceRecord } from './model'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

interface Point { index: number; exact: boolean }

/** Accepts "Jun 2022", "June '22", "06/2022", "2022-06" or "2022". */
export function parseDate(text: string): Point | null {
  const t = text.trim().toLowerCase()
  if (!t) return null
  const at = (year: number, month: number, exact: boolean): Point | null =>
    year >= 1950 && year <= 2100 && month >= 0 && month < 12 ? { index: year * 12 + month, exact } : null
  const full = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y))

  const named = t.match(/^(?:\d{1,2}(?:st|nd|rd|th)?[\s-]+)?([a-z]{3,9})\.?[\s,'’-]+(\d{4}|\d{2})$/)
  if (named) {
    const month = MONTHS.indexOf(named[1].slice(0, 3))
    return month < 0 ? null : at(full(named[2]), month, true)
  }
  const numeric = t.match(/^(\d{1,2})\s*[/.-]\s*(\d{4})$/)
  if (numeric) return at(Number(numeric[2]), Number(numeric[1]) - 1, true)
  const iso = t.match(/^(\d{4})\s*[/.-]\s*(\d{1,2})(?:[/.-]\d{1,2})?$/)
  if (iso) return at(Number(iso[1]), Number(iso[2]) - 1, true)
  const dmy = t.match(/^\d{1,2}[/.-](\d{1,2})[/.-](\d{4})$/)
  if (dmy) return at(Number(dmy[2]), Number(dmy[1]) - 1, true)
  return /^\d{4}$/.test(t) ? at(Number(t), 5, false) : null
}

/** "3 years", "2 yrs 6 months", "18 months", "3" (years). Returns months. */
export function parseDuration(text: string): number | null {
  const t = text.trim().toLowerCase()
  if (/^\d{1,2}(\.\d)?\s*\+?$/.test(t)) return Math.round(parseFloat(t) * 12) || null
  const years = t.match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)\b/)
  const months = t.match(/(\d{1,2})\s*\+?\s*(?:months?|mos?)\b/)
  const total = Math.round((years ? parseFloat(years[1]) * 12 : 0) + (months ? Number(months[1]) : 0))
  return total || null
}

export interface TotalExperience {
  months: number
  /** Some dates were years only. */
  approximate: boolean
  /** Jobs that could not be counted. */
  unknown: number
}

export function totalExperience(records: ExperienceRecord[], now = new Date()): TotalExperience {
  const today = now.getFullYear() * 12 + now.getMonth()
  const spans: [number, number][] = []
  let typed = 0
  let approximate = false
  let unknown = 0

  for (const r of records) {
    if (![r.title, r.company, r.start, r.end, r.duration, r.responsibilities, r.achievements].some(v => v.trim())) continue
    const start = parseDate(r.start)
    const end = r.current || /^(present|current|till\s*date|now)$/i.test(r.end.trim()) ? { index: today, exact: true } : parseDate(r.end)
    if (start && end && end.index >= start.index) {
      const exact = start.exact && end.exact
      // Month ranges are inclusive (Jan–Dec is twelve months). Year-only ranges are the difference in years.
      const until = Math.min(end.index, today) + (exact ? 1 : 0)
      if (until > start.index) { spans.push([start.index, until]); approximate ||= !exact } else unknown++
      continue
    }
    const length = parseDuration(r.duration)
    if (length) typed += length
    else unknown++
  }

  spans.sort((a, b) => a[0] - b[0])
  let months = typed
  let open: [number, number] | null = null
  for (const [from, to] of spans) {
    if (open && from <= open[1]) open[1] = Math.max(open[1], to)
    else {
      if (open) months += open[1] - open[0]
      open = [from, to]
    }
  }
  if (open) months += open[1] - open[0]
  return { months, approximate, unknown }
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']
const word = (n: number) => WORDS[n] ?? String(n)

/** Empty when the figure is too uncertain to state. */
export function durationWords(months: number, approximate: boolean): string {
  if (months <= 0 || (approximate && months < 24)) return ''
  if (months < 12) return `${word(months)} month${months === 1 ? '' : 's'}`
  const years = Math.floor(months / 12)
  const unit = `${word(years)} year${years === 1 ? '' : 's'}`
  if (approximate) return `around ${unit}`
  return months % 12 >= 3 ? `over ${unit}` : unit
}
