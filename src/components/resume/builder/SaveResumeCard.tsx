'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { CONSENT_QUESTION, CONSENT_STATEMENT } from '@/lib/resume/builder/saved'
import type { ResumeData } from '@/lib/resume/builder/model'
import type { TemplateKey } from '@/lib/resume/builder/templates'
import { primaryBtn, secondaryBtn } from './fields'

interface Status { available: boolean; signedIn: boolean; eligible: boolean }

/**
 * Optional saving. Nothing about the resume leaves the browser until the candidate ticks consent and presses Save
 * (or, for a copy they already saved, presses Save changes). The photo is never included.
 */
export function SaveResumeCard({ data, template, colour, savedId, onSaved, onDeclined }: {
  data: ResumeData
  template: TemplateKey
  colour: string | null
  savedId: string | null
  onSaved: (id: string) => void
  onDeclined: () => void
}) {
  const [status, setStatus] = useState<Status | null>(null)
  const [choice, setChoice] = useState<'ask' | 'yes' | 'no'>('ask')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/resume/saved', { cache: 'no-store' })
      if (res.ok) setStatus(await res.json())
    } catch { /* offline: leave the option hidden */ }
  }, [])
  useEffect(() => {
    refresh()
    // Signing in happens in another tab, so check again when the candidate comes back.
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])
  useEffect(() => { setMessage(null) }, [data, template, colour])

  if (!status?.available) return null

  async function save() {
    setBusy(true)
    setMessage(null)
    try {
      const res = await fetch(savedId ? `/api/resume/saved/${savedId}` : '/api/resume/saved', {
        method: savedId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, template, colour, consent: savedId ? undefined : consent }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({ ok: false, text: json.error || 'Your resume could not be saved. Try again.' })
        if (res.status === 401) refresh()
        return
      }
      setMessage({ ok: true, text: savedId ? 'Changes saved.' : 'Saved to your account.' })
      if (!savedId) onSaved(json.id)
    } catch {
      setMessage({ ok: false, text: 'No connection. Your resume is still here; try again.' })
    } finally {
      setBusy(false)
    }
  }

  const note = message && (
    <p role="status" style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: message.ok ? '#047857' : '#be123c' }}>{message.text}</p>
  )

  let body
  if (savedId) {
    body = (
      <>
        <p style={text}>A copy of this resume is saved in your account.</p>
        <button type="button" style={primaryBtn} disabled={busy || !status.signedIn} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
        {!status.signedIn && <p style={text}>Your session ended. <Link href="/auth?role=candidate" target="_blank" style={link}>Sign in</Link> to save changes.</p>}
        {note}
        <Link href="/candidate/resume" target="_blank" style={link}>Manage or delete saved resumes</Link>
      </>
    )
  } else if (choice === 'no') {
    body = (
      <>
        <p style={text}>Not saved. Creating and downloading your resume stays free, with no account.</p>
        <button type="button" style={{ ...secondaryBtn, padding: '6px 11px', fontSize: 12 }} onClick={() => setChoice('ask')}>Save a copy after all</button>
      </>
    )
  } else if (choice === 'ask') {
    body = (
      <>
        <p style={{ ...text, color: '#0d1f4e', fontWeight: 700 }}>{CONSENT_QUESTION}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" style={primaryBtn} onClick={() => setChoice('yes')}>Yes, save it</button>
          <button type="button" style={secondaryBtn} onClick={() => { setChoice('no'); onDeclined() }}>No thanks</button>
        </div>
      </>
    )
  } else if (!status.signedIn) {
    body = (
      <>
        <p style={text}>Saving needs a free job-seeker account. It opens in a new tab, so your resume stays here; come back to this tab when you are signed in.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link href="/auth?role=candidate&tab=register" target="_blank" style={{ ...primaryBtn, textDecoration: 'none' }}>Create account</Link>
          <Link href="/auth?role=candidate&tab=login" target="_blank" style={{ ...secondaryBtn, textDecoration: 'none' }}>Sign in</Link>
        </div>
        <button type="button" style={{ ...link, background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={refresh}>I have signed in</button>
      </>
    )
  } else if (!status.eligible) {
    body = <p style={text}>Saving is available to verified job-seeker accounts. You can still download your resume.</p>
  } else {
    body = (
      <>
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#334155', lineHeight: 1.55 }}>
          <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ marginTop: 3, flex: 'none' }} />
          <span>{CONSENT_STATEMENT} <Link href="/privacy-policy" target="_blank" style={link}>Privacy Policy</Link></span>
        </label>
        <button type="button" style={{ ...primaryBtn, opacity: consent && !busy ? 1 : 0.55 }} disabled={!consent || busy} onClick={save}>
          {busy ? 'Saving…' : 'Save my resume'}
        </button>
        {note}
      </>
    )
  }

  return (
    <section data-testid="save-card" aria-label="Save a copy of your resume"
      style={{ display: 'grid', gap: 10, justifyItems: 'start', background: '#fff', border: '1.5px solid #dbe4ff', borderRadius: 14, padding: 14 }}>
      {body}
    </section>
  )
}

const text = { margin: 0, color: '#475569', fontSize: 12.5, lineHeight: 1.6 } as const
const link = { color: '#1847d4', fontWeight: 700, fontSize: 12.5 } as const
