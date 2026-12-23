'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'
import { suggestions } from '@/lib/resume/builder/writing'

export const inputStyle: CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: '1px solid #cbd5e1', borderRadius: 9,
  padding: '11px 12px', background: '#fff', color: '#0d1f4e', fontFamily: 'inherit', fontSize: 16,
}
export const primaryBtn: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#1847d4',
  color: '#fff', border: '2px solid #1847d4', borderRadius: 12, padding: '10px 20px', minHeight: 44, fontWeight: 800, fontSize: 15, cursor: 'pointer',
}
export const secondaryBtn: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#fff', color: '#1847d4',
  border: '2px solid #1847d4', borderRadius: 10, padding: '8px 16px', minHeight: 42, fontWeight: 800, fontSize: 14, cursor: 'pointer',
}
export const removeBtn: CSSProperties = { ...secondaryBtn, color: '#be123c', border: '2px solid #be123c', background: '#fff1f2' }
/** The one button that moves the candidate forward. */
export const bigBtn: CSSProperties = { ...primaryBtn, minHeight: 52, padding: '12px 26px', fontSize: 16.5 }
export const gridStyle: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(210px,100%),1fr))', gap: 13 }
export const cardStyle: CSSProperties = { border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fbfcff' }

export function Field({ label, required, optional = !required, error, children }: {
  label: string; required?: boolean; optional?: boolean; error?: string; children: ReactNode
}) {
  return (
    <label style={{ display: 'block', minWidth: 0 }}>
      <span style={{ display: 'block', color: '#334155', fontSize: 12.5, fontWeight: 750, marginBottom: 5 }}>
        {label}
        {required && <span style={{ color: '#be123c' }}> *</span>}
        {optional && <span style={{ color: '#64748b', fontWeight: 500 }}> (optional)</span>}
      </span>
      {children}
      {error && <span role="alert" style={{ display: 'block', color: '#be123c', fontSize: 12, marginTop: 4 }}>{error}</span>}
    </label>
  )
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16, marginBottom: 14 }}>
      <h2 style={{ margin: '0 0 4px', color: '#0d1f4e', fontSize: 17 }}>{title}</h2>
      {hint && <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: 12.5 }}>{hint}</p>}
      <div style={{ display: 'grid', gap: 13, marginTop: hint ? 0 : 12 }}>{children}</div>
    </section>
  )
}

/** Textarea with opt-in writing suggestions. Text changes only on Apply. */
export function WritingField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (value: string) => void; placeholder: string
}) {
  const [checkedValue, setCheckedValue] = useState<string | null>(null)
  const [undo, setUndo] = useState<{ from: string; to: string } | null>(null)
  // Suggestions are tied to the exact text checked, so they vanish on edit.
  const found = checkedValue === value ? suggestions(value) : null

  return (
    <div>
      <Field label={label}>
        <textarea spellCheck style={{ ...inputStyle, minHeight: 82, resize: 'vertical' }} value={value}
          onChange={e => onChange(e.target.value)} placeholder={placeholder} />
      </Field>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        <button type="button" style={{ ...secondaryBtn, padding: '6px 11px', fontSize: 12 }} disabled={!value.trim()}
          onClick={() => setCheckedValue(value)}>Check writing</button>
        {undo && undo.to === value && (
          <button type="button" style={{ ...secondaryBtn, padding: '6px 11px', fontSize: 12 }}
            onClick={() => { onChange(undo.from); setUndo(null) }}>Undo — restore my wording</button>
        )}
      </div>
      <div aria-live="polite">
        {found && found.length === 0 && <p style={{ color: '#475569', fontSize: 12, margin: '6px 0 0' }}>No changes to suggest.</p>}
        {found?.map(s => (
          <div key={s.kind} style={{ ...cardStyle, marginTop: 8, background: '#f0f5ff' }}>
            <p style={{ margin: '0 0 4px', fontSize: 11.5, fontWeight: 800, color: '#1847d4' }}>{s.label} suggestion</p>
            <p style={{ margin: '0 0 8px', fontSize: 13, color: '#0d1f4e', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{s.text}</p>
            <button type="button" style={{ ...primaryBtn, padding: '6px 14px', fontSize: 12 }}
              onClick={() => { setUndo({ from: value, to: s.text }); onChange(s.text); setCheckedValue(null) }}>Apply</button>
          </div>
        ))}
      </div>
    </div>
  )
}
