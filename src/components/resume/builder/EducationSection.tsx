'use client'

import {
  EDUCATION_FIELDS, EDUCATION_LEVELS, FIXED_QUALIFICATION, changeLevel, emptyEducation,
  type EducationLevel, type EducationRecord,
} from '@/lib/resume/builder/model'
import { QUALIFICATIONS, SENIOR_SCHOOL } from '@/lib/resume/builder/options'
import { Combobox } from './Combobox'
import { Field, Section, cardStyle, gridStyle, inputStyle, removeBtn, secondaryBtn } from './fields'

export function EducationSection({ records, errors, onChange }: {
  records: EducationRecord[]; errors: Record<string, string>; onChange: (records: EducationRecord[]) => void
}) {
  const replace = (next: EducationRecord) => onChange(records.map(r => (r.id === next.id ? next : r)))

  return (
    <Section title="Education" hint="Add each qualification separately. Fields change with the level you pick.">
      {records.map((record, index) => (
        <fieldset key={record.id} data-testid="education-record" style={{ ...cardStyle, margin: 0, minWidth: 0 }}>
          <legend style={{ fontSize: 12.5, fontWeight: 800, color: '#0d1f4e', padding: '0 6px' }}>Qualification {index + 1}</legend>
          <div style={gridStyle}>
            <Field label="Education level" required error={errors[`${record.id}.level`]}>
              <select style={inputStyle} value={record.level}
                onChange={e => replace(changeLevel(record, e.target.value as EducationLevel))}>
                <option value="">Select level</option>
                {EDUCATION_LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </Field>
            {record.level === 'secondary' && (
              <Field label="Qualification" optional={false}>
                <input style={{ ...inputStyle, background: '#f1f5f9' }} value={FIXED_QUALIFICATION[record.level]} readOnly />
              </Field>
            )}
            {record.level && EDUCATION_FIELDS[record.level].map(field => {
              // Qualification names are searchable, and any other name can be typed.
              const options = field.key === 'degree' ? QUALIFICATIONS[record.level]
                : field.key === 'course' ? (record.level === 'senior' ? SENIOR_SCHOOL : QUALIFICATIONS[record.level]) : undefined
              return options?.length ? (
                <Combobox key={`${record.level}-${field.key}`} label={field.label} required={field.required}
                  error={errors[`${record.id}.${field.key}`]} value={record[field.key]} placeholder={field.placeholder}
                  groups={[{ label: 'Common choices', options }]} onChange={v => replace({ ...record, [field.key]: v })} />
              ) : (
              <Field key={`${record.level}-${field.key}`} label={field.label} required={field.required} error={errors[`${record.id}.${field.key}`]}>
                <input style={inputStyle} value={record[field.key]} placeholder={field.placeholder}
                  inputMode={field.key === 'year' ? 'numeric' : undefined}
                  onChange={e => replace({ ...record, [field.key]: e.target.value })} />
              </Field>
              )
            })}
          </div>
          {records.length > 1 && (
            <button type="button" style={{ ...removeBtn, marginTop: 10 }} aria-label={`Remove qualification ${index + 1}`}
              onClick={() => onChange(records.filter(r => r.id !== record.id))}>Remove</button>
          )}
        </fieldset>
      ))}
      {errors.education && <p role="alert" style={{ color: '#be123c', fontSize: 12, margin: 0 }}>{errors.education}</p>}
      <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => onChange([...records, emptyEducation()])}>
        + Add qualification
      </button>
    </Section>
  )
}
