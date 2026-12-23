'use client'

/** Shown only when the server says an AI service is connected. */
import { useEffect, useState } from 'react'
import { assistPayload, type AssistDrafts } from '@/lib/resume/builder/assist'
import type { ResumeData } from '@/lib/resume/builder/model'
import { cardStyle, secondaryBtn } from './fields'

export type AiDrafts = AssistDrafts

export function AiAssist({ data, onDrafts }: { data: ResumeData; onDrafts: (drafts: AiDrafts) => void }) {
  const [available, setAvailable] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/resume/assist', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(j => setAvailable(j?.available === true))
      .catch(() => {})
  }, [])

  if (!available) return null

  async function draft() {
    setBusy(true)
    setMessage('')
    try {
      const res = await fetch('/api/resume/assist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent: true, request: assistPayload(data) }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      onDrafts(json)
      setMessage('AI suggestions were added under each job and the summary. Tick or choose only what is true.')
    } catch (e) {
      setMessage(`${(e as Error).message || 'AI drafting did not work.'} The other suggestions still work.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ ...cardStyle, marginBottom: 14 }}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#334155' }}>
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
        <span>
          Send my job titles, qualification, skills and duty notes to an outside AI service to draft more suggestions.
          My name, contact details, employers and college are not sent.
        </span>
      </label>
      <button type="button" style={{ ...secondaryBtn, marginTop: 8 }} disabled={!consent || busy || !data.targetRole.trim()} onClick={draft}>
        {busy ? 'Drafting…' : 'Draft with AI'}
      </button>
      {message && <p role="status" style={{ margin: '8px 0 0', fontSize: 12.5, color: '#475569' }}>{message}</p>}
    </div>
  )
}
