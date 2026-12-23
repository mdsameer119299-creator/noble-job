/**
 * Unfinished-form progress, kept only in this browser. The photo is never stored.
 * Callers pass sessionStorage (survives a refresh) or, if the candidate asks, localStorage.
 */
import { emptyResume, type ResumeData } from './model'
import { sanitizeResume } from './saved'

export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const KEY = 'nj-resume-draft-v1'

/** True once the candidate has entered anything of their own. */
export function hasContent(data: ResumeData): boolean {
  const strip = (value: ResumeData) => JSON.stringify(value, (k, v) => (k === 'id' ? undefined : v))
  return strip(data) !== strip(emptyResume())
}

export function clearDraft(store: DraftStorage): void {
  try { store.removeItem(KEY) } catch { /* storage blocked */ }
}

export function saveDraft(store: DraftStorage, data: ResumeData, step: number): void {
  if (!hasContent(data)) return clearDraft(store)
  try {
    store.setItem(KEY, JSON.stringify({ data: sanitizeResume(data), step }))
  } catch { /* storage full or blocked: the form still works */ }
}

export function loadDraft(store: DraftStorage): { data: ResumeData; step: number } | null {
  try {
    const parsed = JSON.parse(store.getItem(KEY) ?? 'null')
    const data = sanitizeResume(parsed?.data)
    if (!data || !hasContent(data)) return null
    return { data, step: Number.isInteger(parsed.step) && parsed.step >= 0 ? parsed.step : 0 }
  } catch {
    return null
  }
}
