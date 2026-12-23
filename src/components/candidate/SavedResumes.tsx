'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

interface Row { id: string; title: string; template: string; updated_at: string }

/** Resumes the candidate chose to save from the builder: open, download the data, delete, or withdraw consent. */
export function SavedResumes() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/resume/saved', { cache: 'no-store' }).catch(() => null)
    const json = res?.ok ? await res.json() : null
    setRows(json?.available ? json.resumes : null)
  }, [])
  useEffect(() => { load() }, [load])

  if (!rows) return null

  async function remove(path: string, done: string) {
    const res = await fetch(path, { method: 'DELETE' }).catch(() => null)
    setMessage(res?.ok ? done : 'Could not delete. Try again.')
    setConfirming(null)
    load()
  }

  async function download(row: Row) {
    const res = await fetch(`/api/resume/saved/${row.id}`, { cache: 'no-store' })
    if (!res.ok) return setMessage('Could not download. Try again.')
    const url = URL.createObjectURL(new Blob([JSON.stringify((await res.json()).resume, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'my-resume-data.json' })
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section aria-label="Saved resumes" style={card}>
      <h2 style={{ fontSize: 16, fontWeight: 900, color: '#0d1f4e', margin: 0 }}>Resumes you built and saved</h2>
      {message && <p role="status" style={{ margin: 0, fontSize: 13, color: '#334155' }}>{message}</p>}
      {rows.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>
          Nothing saved. <Link href="/resume/build" style={link}>Build a resume</Link> and choose to save it.
        </p>
      ) : (
        <>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {rows.map(row => (
              <li key={row.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                  <div style={{ fontWeight: 800, color: '#0d1f4e', fontSize: 14, overflowWrap: 'anywhere' }}>{row.title || 'Resume'}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Updated {new Date(row.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                </div>
                <Link href={`/resume/build?saved=${row.id}`} style={link}>Edit</Link>
                <button type="button" style={button} onClick={() => download(row)}>Download data</button>
                {confirming === row.id
                  ? <button type="button" style={{ ...button, color: '#be123c' }} onClick={() => remove(`/api/resume/saved/${row.id}`, 'Deleted.')}>Confirm delete</button>
                  : <button type="button" style={{ ...button, color: '#be123c' }} onClick={() => setConfirming(row.id)}>Delete</button>}
              </li>
            ))}
          </ul>
          {confirming === 'all'
            ? <button type="button" style={{ ...button, color: '#be123c', justifySelf: 'start' }} onClick={() => remove('/api/resume/saved', 'Consent withdrawn. All saved resumes were deleted.')}>Confirm: withdraw consent and delete all</button>
            : <button type="button" style={{ ...button, justifySelf: 'start' }} onClick={() => setConfirming('all')}>Withdraw consent and delete all</button>}
        </>
      )}
    </section>
  )
}

const card = { display: 'grid', gap: 12, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 14, padding: 20 } as const
const link = { color: '#1847d4', fontWeight: 700, fontSize: 13 } as const
const button = { background: 'none', border: 0, padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: 13, color: '#1847d4' } as const
