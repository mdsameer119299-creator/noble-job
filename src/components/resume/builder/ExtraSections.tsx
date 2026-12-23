'use client'

/** Optional sections. Each stays closed until the candidate adds it, and empty ones never print. */
import { useState, type ReactNode } from 'react'
import { achievementStarters, certificationSuggestions } from '@/lib/resume/builder/generate'
import { emptyEntry, type EntryRecord, type ResumeData } from '@/lib/resume/builder/model'
import { AchievementStarters } from './Suggestions'
import { Field, Section, WritingField, cardStyle, gridStyle, inputStyle, removeBtn, secondaryBtn } from './fields'

type Update = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void

const chip = { ...secondaryBtn, padding: '5px 10px', fontSize: 12 } as const

function Optional({ title, hint, filled, add, onOpen, children }: {
  title: string; hint: string; filled: boolean; add: string; onOpen?: () => void; children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  if (open || filled) return <Section title={title} hint={hint}>{children}</Section>
  return (
    <div style={{ ...cardStyle, background: '#fff', marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ minWidth: 0, flex: '1 1 220px' }}>
        <p style={{ margin: 0, fontWeight: 800, color: '#0d1f4e', fontSize: 14 }}>{title}</p>
        <p style={{ margin: 0, color: '#64748b', fontSize: 12 }}>{hint}</p>
      </div>
      <button type="button" style={secondaryBtn} onClick={() => { setOpen(true); onOpen?.() }}>{add}</button>
    </div>
  )
}

interface EntryCopy {
  title: string; hint: string; add: string; noun: string
  name: [label: string, placeholder: string]; organisation: [string, string]; period: string; details: string
}

export const ENTRY_COPY: Record<'internships' | 'training' | 'volunteering', EntryCopy> = {
  internships: {
    title: 'Internships', hint: 'Training at a company or organisation, paid or unpaid.', add: '+ Add internship', noun: 'Internship',
    name: ['Internship role', 'e.g. Marketing Intern'], organisation: ['Organisation', 'e.g. ABC Company'], period: 'e.g. May 2025 – Jul 2025',
    details: 'e.g. Prepared posts for the company’s social media page.',
  },
  training: {
    title: 'Training', hint: 'Courses, workshops and on-the-job training without a certificate of their own.', add: '+ Add training', noun: 'Training',
    name: ['Training or course name', 'e.g. Spoken English course'], organisation: ['Conducted by', 'e.g. District Skill Centre'], period: 'e.g. 3 months, 2025',
    details: 'e.g. Practised customer conversations and telephone etiquette.',
  },
  volunteering: {
    title: 'Volunteer Experience', hint: 'Unpaid work for a school, community or charity.', add: '+ Add volunteer work', noun: 'Volunteer role',
    name: ['Role', 'e.g. Event Volunteer'], organisation: ['Organisation', 'e.g. National Service Scheme (NSS)'], period: 'e.g. 2024',
    details: 'e.g. Helped organise a blood donation camp.',
  },
}

export function EntrySection({ kind, records, onChange }: {
  kind: keyof typeof ENTRY_COPY; records: EntryRecord[]; onChange: (records: EntryRecord[]) => void
}) {
  const copy = ENTRY_COPY[kind]
  const patch = (id: string, over: Partial<EntryRecord>) => onChange(records.map(r => (r.id === id ? { ...r, ...over } : r)))
  return (
    <Optional title={copy.title} hint={copy.hint} add={copy.add} filled={records.length > 0} onOpen={() => { if (!records.length) onChange([emptyEntry()]) }}>
      {records.map((record, index) => (
        <fieldset key={record.id} data-testid={`${kind}-record`} style={{ ...cardStyle, margin: 0, minWidth: 0 }}>
          <legend style={{ fontSize: 12.5, fontWeight: 800, color: '#0d1f4e', padding: '0 6px' }}>{copy.noun} {index + 1}</legend>
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={gridStyle}>
              <Field label={copy.name[0]}><input style={inputStyle} value={record.title} placeholder={copy.name[1]} onChange={e => patch(record.id, { title: e.target.value })} /></Field>
              <Field label={copy.organisation[0]}><input style={inputStyle} value={record.organisation} placeholder={copy.organisation[1]} onChange={e => patch(record.id, { organisation: e.target.value })} /></Field>
              <Field label="When or how long"><input style={inputStyle} value={record.period} placeholder={copy.period} onChange={e => patch(record.id, { period: e.target.value })} /></Field>
            </div>
            <WritingField label="What you did" value={record.details} onChange={v => patch(record.id, { details: v })} placeholder={copy.details} />
          </div>
          <button type="button" style={{ ...removeBtn, marginTop: 10 }} aria-label={`Remove ${copy.noun.toLowerCase()} ${index + 1}`}
            onClick={() => onChange(records.filter(r => r.id !== record.id))}>Remove</button>
        </fieldset>
      ))}
      <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => onChange([...records, emptyEntry()])}>{copy.add}</button>
    </Optional>
  )
}

const LINE_SECTIONS: { key: 'awards' | 'memberships' | 'publications' | 'references'; title: string; hint: string; add: string; placeholder: string }[] = [
  { key: 'awards', title: 'Awards', hint: 'Named awards and prizes. One per line.', add: '+ Add awards', placeholder: 'e.g. First prize, district typing competition, 2025' },
  { key: 'memberships', title: 'Professional Memberships', hint: 'Institutes and associations you belong to. One per line.', add: '+ Add memberships', placeholder: 'e.g. Member, Institute of Cost Accountants of India' },
  { key: 'publications', title: 'Publications', hint: 'Articles, papers or books you wrote. One per line.', add: '+ Add publications', placeholder: 'e.g. “Digital payments in small towns”, college journal, 2025' },
  { key: 'references', title: 'References', hint: 'Add a person only with their permission. One per line.', add: '+ Add references', placeholder: 'e.g. Mr. R. Sharma, Principal, ABC College, 98765 43210' },
]

export function ExtraSections({ data, errors, update }: { data: ResumeData; errors: Record<string, string>; update: Update }) {
  const addLine = (key: 'certifications' | 'achievements', line: string) =>
    update(key, data[key].trim() ? `${data[key].replace(/\n+$/, '')}\n${line}` : line)
  const certifications = certificationSuggestions(data)

  return (
    <>
      <p style={{ margin: '0 0 10px', fontSize: 12.5, color: '#475569' }}>Everything here is optional. Add what you have, or press Continue to skip.</p>
      <Optional title="Certifications" hint="Certificates and licences you actually hold. One per line." add="+ Add certifications" filled={!!data.certifications.trim()}>
        <WritingField label="Certifications" value={data.certifications} onChange={v => update('certifications', v)} placeholder="e.g. CCC — NIELIT, 2024" />
        {certifications.length > 0 && (
          <div data-testid="certification-suggestions">
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#64748b' }}>Common for your role. Add one only if you have completed it.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {certifications.map(c => <button key={c} type="button" style={chip} onClick={() => addLine('certifications', c)}>+ {c}</button>)}
            </div>
          </div>
        )}
      </Optional>
      <EntrySection kind="training" records={data.training} onChange={v => update('training', v)} />
      <Optional title="Achievements" hint="Results of your own work or study. One per line." add="+ Add achievements" filled={!!data.achievements.trim()}>
        <WritingField label="Achievements" value={data.achievements} onChange={v => update('achievements', v)} placeholder="e.g. Scored the highest marks in Accountancy in my batch." />
        {errors.achievements && <p role="alert" style={{ color: '#be123c', fontSize: 12, margin: 0 }}>{errors.achievements}</p>}
        <AchievementStarters starters={achievementStarters(data)} onAdd={line => addLine('achievements', line)} />
      </Optional>
      <EntrySection kind="volunteering" records={data.volunteering} onChange={v => update('volunteering', v)} />
      {LINE_SECTIONS.map(s => (
        <Optional key={s.key} title={s.title} hint={s.hint} add={s.add} filled={!!data[s.key].trim()}>
          <WritingField label={s.title} value={data[s.key]} onChange={v => update(s.key, v)} placeholder={s.placeholder} />
          {s.key === 'references' && !data.references.trim() && (
            <button type="button" style={{ ...chip, justifySelf: 'start' }} onClick={() => update('references', 'Available on request')}>Use “Available on request”</button>
          )}
        </Optional>
      ))}
    </>
  )
}
