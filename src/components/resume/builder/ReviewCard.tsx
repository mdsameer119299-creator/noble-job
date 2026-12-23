'use client'

/** Last look before export. Download stays off until the candidate confirms the current content. */
import { useState } from 'react'
import { missingInfo, repeatedLines } from '@/lib/resume/builder/generate'
import type { ResumeData } from '@/lib/resume/builder/model'
import { objectiveText, primaryKind, professionalText } from '@/lib/resume/builder/summary'
import { cardStyle, inputStyle } from './fields'

export function ReviewCard({ data, approved, highlight, onApprove, onSummary }: {
  data: ResumeData; approved: boolean; highlight?: boolean; onApprove: (ok: boolean) => void; onSummary: (text: string) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const notes = missingInfo(data)
  const repeats = repeatedLines(data)
  const kind = primaryKind(data)
  return (
    <div data-testid="review-card" style={{ ...cardStyle, background: '#fff' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 15, color: '#0d1f4e' }}>Check before you download</h3>
      {repeats.length > 0 && (
        <p role="alert" style={{ margin: '0 0 8px', fontSize: 12.5, color: '#be123c' }}>
          {repeats.length === 1 ? 'One line is' : `${repeats.length} lines are`} repeated in more than one job. Edit your details so each job reads differently.
        </p>
      )}
      {notes.length > 0 && (
        <ul style={{ margin: '0 0 10px', paddingLeft: 18, fontSize: 12.5, color: '#5b4a2f' }}>
          {notes.slice(0, 6).map(n => <li key={n}>{n}</li>)}
        </ul>
      )}
      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 750, color: '#334155' }}>
        {kind === 'summary' ? 'Professional summary' : 'Career objective'} on your resume
        <textarea style={{ ...inputStyle, minHeight: 112, resize: 'vertical', marginTop: 5, fontWeight: 400 }} value={draft ?? (kind === 'summary' ? professionalText(data) : objectiveText(data))}
          onChange={e => { setDraft(e.target.value); onSummary(e.target.value) }} />
      </label>
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 10, padding: 12, fontSize: 14.5, color: '#0d1f4e', fontWeight: 800, cursor: 'pointer',
        border: `2px solid ${highlight ? '#be123c' : '#1847d4'}`, borderRadius: 10, background: highlight ? '#fff1f2' : '#f0f5ff' }}>
        <input type="checkbox" checked={approved} onChange={e => onApprove(e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} />
        <span>I have read my resume and everything on it is true.</span>
      </label>
    </div>
  )
}
