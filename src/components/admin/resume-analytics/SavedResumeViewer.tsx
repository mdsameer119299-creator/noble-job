'use client'

import { useEffect, useState } from 'react'
import { sanitizeResume } from '@/lib/resume/builder/saved'
import { templateInfo, type TemplateKey } from '@/lib/resume/builder/templates'
import { resolveTheme } from '@/lib/resume/builder/themes'
import { ResumeDocument } from '@/components/resume/builder/ResumeDocument'
import type { ResumeData } from '@/lib/resume/builder/model'
import { templateName } from './labels'

interface Row { id: string; title: string; name: string; template: string; consented_at: string; updated_at: string }

const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** Only resumes whose owners agreed to save them exist here. Opening one is recorded. */
export function SavedResumeViewer() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [open, setOpen] = useState<{ data: ResumeData; template: TemplateKey; colour: string | null } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/resume-analytics/saved', { cache: 'no-store' })
      .then(async res => {
        const json = await res.json()
        if (!res.ok) throw new Error(json.error)
        setRows(json.resumes)
      })
      .catch(e => setError(e.message || 'Could not load saved resumes.'))
  }, [])

  async function view(id: string) {
    setError('')
    const res = await fetch(`/api/admin/resume-analytics/saved/${id}`, { cache: 'no-store' })
    const json = await res.json()
    const data = res.ok ? sanitizeResume(json.resume.data) : null
    if (!data) return setError(json.error || 'Could not open this resume.')
    setOpen({ data, template: json.resume.template, colour: json.resume.colour })
  }

  if (error && !rows) return <p role="alert" style={{ color: '#be123c' }}>{error}</p>
  if (!rows) return <p style={{ color: '#64748b' }}>Loading…</p>

  return (
    <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
      <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Personal data, saved with the candidate’s consent. Open a resume only when you need to; each view is logged.</p>
      {error && <p role="alert" style={{ color: '#be123c', margin: 0 }}>{error}</p>}
      {open ? (
        <>
          <button type="button" onClick={() => setOpen(null)} style={{ justifySelf: 'start', cursor: 'pointer', padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', background: '#fff', fontWeight: 700 }}>Back to list</button>
          <ResumeDocument data={open.data} template={open.template} theme={resolveTheme(open.colour, templateInfo(open.template).defaultTheme)} photo={null} />
        </>
      ) : rows.length === 0 ? (
        <p style={{ color: '#64748b' }}>No saved resumes.</p>
      ) : (
        <div style={{ overflowX: 'auto', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 14 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr>{['Candidate', 'Job role', 'Template', 'Consent given', 'Updated', ''].map(h => <th key={h} style={{ textAlign: 'left', padding: 10, color: '#64748b', borderBottom: '1px solid #e2e8f0' }}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  {[r.name, r.title, templateName(r.template), date(r.consented_at), date(r.updated_at)].map((v, i) => <td key={i} style={{ padding: 10, borderBottom: '1px solid #f1f5f9' }}>{v}</td>)}
                  <td style={{ padding: 10, borderBottom: '1px solid #f1f5f9' }}><button type="button" onClick={() => view(r.id)} style={{ background: 'none', border: 0, color: '#1847d4', fontWeight: 700, cursor: 'pointer' }}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
