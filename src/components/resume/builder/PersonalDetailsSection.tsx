'use client'

/** Address and other personal details. Every box is optional; only filled ones appear on the resume. */
import { GENDERS, MARITAL_STATUSES, MAX_DETAILS, emptyDetail, type DetailRecord, type ResumeData } from '@/lib/resume/builder/model'
import { Field, Section, gridStyle, inputStyle, removeBtn, secondaryBtn, cardStyle } from './fields'

type TextKey = 'state' | 'pincode' | 'fatherName' | 'motherName' | 'dateOfBirth' | 'gender' | 'maritalStatus'
  | 'nationality' | 'drivingLicence' | 'passport'

export function PersonalDetailsSection({ data, errors, update }: {
  data: ResumeData
  errors: Record<string, string>
  update: <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void
}) {
  const box = (key: TextKey, label: string, placeholder: string, props: { type?: string; autoComplete?: string } = {}) => (
    <Field label={label} error={errors[key]}>
      <input type={props.type ?? 'text'} autoComplete={props.autoComplete} style={inputStyle} value={data[key]}
        placeholder={placeholder} onChange={e => update(key, e.target.value)} />
    </Field>
  )
  const choice = (key: TextKey, label: string, options: string[]) => (
    <Field label={label}>
      <select style={inputStyle} value={data[key]} onChange={e => update(key, e.target.value)}>
        <option value="">Leave out</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </Field>
  )
  const area = (key: 'address' | 'permanentAddress', label: string, placeholder: string, autoComplete?: string) => (
    <Field label={label}>
      <textarea autoComplete={autoComplete} style={{ ...inputStyle, minHeight: 62, resize: 'vertical' }} value={data[key]}
        placeholder={placeholder} onChange={e => update(key, e.target.value)} />
    </Field>
  )
  const patch = (id: string, change: Partial<DetailRecord>) =>
    update('otherDetails', data.otherDetails.map(d => (d.id === id ? { ...d, ...change } : d)))

  return (
    <Section title="Address and other details"
      hint="All optional, for freshers and experienced candidates alike. Only what you fill in appears on your resume, under Personal Details. Some employers ask for these; many do not need them.">
      {area('address', 'Address', 'House number, street, area', 'street-address')}
      <div style={gridStyle}>
        {box('state', 'State', 'e.g. Uttar Pradesh', { autoComplete: 'address-level1' })}
        {box('pincode', 'PIN code', 'e.g. 226024', { autoComplete: 'postal-code' })}
      </div>
      {area('permanentAddress', 'Permanent address, if different', 'Leave blank if it is the same')}
      <div style={gridStyle}>
        {box('fatherName', 'Father’s name', 'Full name')}
        {box('motherName', 'Mother’s name', 'Full name')}
        {box('dateOfBirth', 'Date of birth', '', { type: 'date', autoComplete: 'bday' })}
        {choice('gender', 'Gender', GENDERS)}
        {choice('maritalStatus', 'Marital status', MARITAL_STATUSES)}
        {box('nationality', 'Nationality', 'e.g. Indian')}
        {box('drivingLicence', 'Driving licence', 'e.g. Two-wheeler and car')}
        {box('passport', 'Passport', 'e.g. Valid up to 2030')}
      </div>
      {data.otherDetails.map((detail, index) => (
        <fieldset key={detail.id} data-testid="other-detail" style={{ ...cardStyle, margin: 0, minWidth: 0 }}>
          <legend style={{ fontSize: 12.5, fontWeight: 800, color: '#0d1f4e', padding: '0 6px' }}>Your detail {index + 1}</legend>
          <div style={gridStyle}>
            <Field label="Name of the detail"><input style={inputStyle} value={detail.label} placeholder="e.g. Willing to relocate" onChange={e => patch(detail.id, { label: e.target.value })} /></Field>
            <Field label="Your answer"><input style={inputStyle} value={detail.value} placeholder="e.g. Yes" onChange={e => patch(detail.id, { value: e.target.value })} /></Field>
          </div>
          <button type="button" style={{ ...removeBtn, marginTop: 10 }} aria-label={`Remove your detail ${index + 1}`}
            onClick={() => update('otherDetails', data.otherDetails.filter(d => d.id !== detail.id))}>Remove</button>
        </fieldset>
      ))}
      {data.otherDetails.length < MAX_DETAILS && (
        <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }}
          onClick={() => update('otherDetails', [...data.otherDetails, emptyDetail()])}>+ Add another detail</button>
      )}
      <p style={{ margin: 0, color: '#64748b', fontSize: 12 }}>For your safety, do not put Aadhaar, PAN, passport or bank account numbers on a resume.</p>
    </Section>
  )
}
