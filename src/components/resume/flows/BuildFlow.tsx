'use client'

import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { track, AcqEvent } from '@/lib/analytics/events'

type EducationEntry = {
  id: number
  level: string
  qualification: string
  specialization: string
  institution: string
  board: string
  passingYear: string
  grade: string
}

type ResumeData = {
  fullName: string
  email: string
  phone: string
  location: string
  targetRole: string
  education: EducationEntry[]
  skills: string
  experience: string
  projects: string
  certifications: string
}

const makeEducation = (id = 1): EducationEntry => ({
  id, level: 'Graduation', qualification: '', specialization: '',
  institution: '', board: '', passingYear: '', grade: '',
})

const EMPTY: ResumeData = {
  fullName: '', email: '', phone: '', location: '', targetRole: '',
  education: [makeEducation()], skills: '', experience: '', projects: '', certifications: '',
}

const inputStyle = {
  width: '100%', boxSizing: 'border-box' as const, border: '1px solid #cbd5e1',
  borderRadius: 9, padding: '10px 12px', background: '#fff', color: '#0d1f4e',
  font: 'inherit', fontSize: 13.5, minHeight: 41,
}
const labelStyle = { display: 'block', color: '#334155', fontSize: 12.5, fontWeight: 750, marginBottom: 5 }
const primaryBtn = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  background: '#1847d4', color: '#fff', border: 'none', borderRadius: 10,
  padding: '11px 18px', fontWeight: 800, fontSize: 13.5, cursor: 'pointer',
} as const
const secondaryBtn = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  background: '#fff', color: '#1847d4', border: '1px solid #cbd5e1',
  borderRadius: 10, padding: '10px 16px', fontWeight: 750, fontSize: 13.5, cursor: 'pointer',
} as const
const educationLevels = ['10th / Secondary', '12th / Senior Secondary', 'Diploma / ITI', 'Graduation', 'Post Graduation', 'Doctorate', 'Other']

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label style={{ display: 'block', minWidth: 0 }}><span style={labelStyle}>{label}{required ? ' *' : ''}</span>{children}</label>
}

function makeSummary(data: ResumeData, skills: string[]) {
  const role = data.targetRole.trim()
  const experience = data.experience.trim()
  const latestEducation = [...data.education].reverse().find(item => item.qualification.trim())
  const parts: string[] = []
  if (role) parts.push(experience
    ? \`Candidate pursuing opportunities as a \${role}\`
    : \`Motivated entry-level candidate seeking an opportunity as a \${role}\`)
  if (latestEducation) {
    parts.push(\`with a \${latestEducation.qualification.trim()} qualification\`)
    if (latestEducation.specialization.trim()) parts.push(\`specialising in \${latestEducation.specialization.trim()}\`)
  }
  if (skills.length) parts.push(\`bringing skills in \${skills.join(', ')}\`)
  if (experience) parts.push('with practical experience detailed below')
  return parts.length ? parts.join(', ') + '.' : ''
}

function contentLines(value: string) {
  return value.split(/\n|;|•/g).map(line => line.trim().replace(/^[-*]\s*/, '')).filter(Boolean)
}

function educationDescription(item: EducationEntry) {
  return [item.qualification, item.specialization, item.institution, item.board, item.passingYear, item.grade]
    .map(value => value.trim()).filter(Boolean)
}

export function BuildFlow() {
  const [data, setData] = useState<ResumeData>(EMPTY)
  const [showPreview, setShowPreview] = useState(false)
  const [error, setError] = useState('')
  const skills = useMemo(() => data.skills.split(',').map(s => s.trim()).filter(Boolean), [data.skills])
  const summary = useMemo(() => makeSummary(data, skills), [data, skills])

  function update<K extends keyof Omit<ResumeData, 'education'>>(key: K, value: ResumeData[K]) {
    setData(current => ({ ...current, [key]: value }))
    if (error) setError('')
  }

  function updateEducation(id: number, key: keyof Omit<EducationEntry, 'id'>, value: string) {
    setData(current => ({ ...current, education: current.education.map(item => item.id === id ? { ...item, [key]: value } : item) }))
    if (error) setError('')
  }

  function addEducation() {
    setData(current => ({ ...current, education: [...current.education, makeEducation(Math.max(0, ...current.education.map(item => item.id)) + 1)] }))
  }

  function removeEducation(id: number) {
    setData(current => ({ ...current, education: current.education.filter(item => item.id !== id) }))
    if (error) setError('')
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!data.fullName.trim() || !data.targetRole.trim() || !data.education.some(item => item.qualification.trim())) {
      setError('Please enter your name, desired job role and at least one education qualification.')
      return
    }
    track(AcqEvent.RESUME_BUILD_METHOD_SELECTED, { method: 'scratch' })
    setShowPreview(true)
  }

  function printResume() { window.print() }

  if (showPreview) {
    return (
      <div>
        <div className="resume-editor-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <button type="button" onClick={() => setShowPreview(false)} style={secondaryBtn}>← Edit details</button>
          <button type="button" onClick={printResume} style={primaryBtn}>↓ Download / Save as PDF</button>
        </div>
        <p className="resume-editor-actions" style={{ color: '#64748b', fontSize: 12, margin: '0 0 12px' }}>
          Choose “Save as PDF” in your browser’s print window. Your resume is created locally and is not uploaded.
        </p>
        <article className="noble-resume-print" aria-label="Resume preview" style={{
          background: '#fff', color: '#172033', border: '1px solid #dbe2ea', borderRadius: 12,
          padding: 'clamp(20px, 5vw, 42px)', boxShadow: '0 8px 30px rgba(15,23,42,.06)',
          fontFamily: 'Arial, sans-serif', minHeight: 650,
        }}>
          <header style={{ borderBottom: '2px solid #1847d4', paddingBottom: 18, marginBottom: 20 }}>
            <h2 style={{ color: '#102653', fontSize: 29, margin: '0 0 6px', letterSpacing: '.01em' }}>{data.fullName}</h2>
            <p style={{ color: '#1847d4', fontSize: 15, fontWeight: 700, margin: '0 0 10px' }}>{data.targetRole}</p>
            <p style={{ color: '#475569', fontSize: 11.5, lineHeight: 1.6, margin: 0 }}>
              {[data.email, data.phone, data.location].filter(Boolean).join('  |  ')}
            </p>
          </header>
          {summary && <section style={sectionStyle}><h3 style={sectionHeading}>PROFESSIONAL PROFILE</h3><p style={paragraphStyle}>{summary}</p></section>}
          {!data.experience.trim() && <section style={sectionStyle}><h3 style={sectionHeading}>CAREER OBJECTIVE</h3><p style={paragraphStyle}>To begin my career as a {data.targetRole}, apply my academic knowledge and skills, and contribute positively while learning and growing in a professional environment.</p></section>}
          <section style={sectionStyle}>
            <h3 style={sectionHeading}>EDUCATION</h3>
            {data.education.filter(item => item.qualification.trim()).map(item => (
              <div key={item.id} style={{ marginBottom: 12, breakInside: 'avoid' }}>
                <p style={{ ...paragraphStyle, fontWeight: 700 }}>{item.qualification}{item.specialization ? \` — \${item.specialization}\` : ''}</p>
                {(item.institution || item.board) && <p style={paragraphStyle}>{[item.institution, item.board].filter(Boolean).join(' · ')}</p>}
                {(item.passingYear || item.grade) && <p style={{ ...paragraphStyle, color: '#64748b', fontSize: 11.5 }}>{[item.passingYear, item.grade].filter(Boolean).join(' · ')}</p>}
              </div>
            ))}
          </section>
          {skills.length > 0 && <section style={sectionStyle}><h3 style={sectionHeading}>KEY SKILLS</h3><p style={paragraphStyle}>{skills.join('  •  ')}</p></section>}
          {data.experience.trim() && <section style={sectionStyle}><h3 style={sectionHeading}>WORK EXPERIENCE</h3><ul style={{ ...paragraphStyle, paddingLeft: 18 }}>{contentLines(data.experience).map((line, index) => <li key={index} style={{ marginBottom: 4 }}>{line}</li>)}</ul></section>}
          {data.projects.trim() && <section style={sectionStyle}><h3 style={sectionHeading}>PROJECTS</h3><ul style={{ ...paragraphStyle, paddingLeft: 18 }}>{contentLines(data.projects).map((line, index) => <li key={index} style={{ marginBottom: 4 }}>{line}</li>)}</ul></section>}
          {data.certifications.trim() && <section style={sectionStyle}><h3 style={sectionHeading}>CERTIFICATIONS & ACHIEVEMENTS</h3><ul style={{ ...paragraphStyle, paddingLeft: 18 }}>{contentLines(data.certifications).map((line, index) => <li key={index} style={{ marginBottom: 4 }}>{line}</li>)}</ul></section>}
          <footer style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, marginTop: 28, color: '#94a3b8', fontSize: 9 }}>
            Prepared with Noble Job · Please review all details before applying.
          </footer>
        </article>
        <style jsx global>{\`
          @media print {
            @page { size: A4; margin: 14mm; }
            body * { visibility: hidden !important; }
            .noble-resume-print, .noble-resume-print * { visibility: visible !important; }
            .noble-resume-print {
              position: absolute !important; left: 0 !important; top: 0 !important;
              width: 100% !important; min-height: 0 !important; padding: 0 !important;
              border: 0 !important; border-radius: 0 !important; box-shadow: none !important;
              color: #172033 !important; background: #fff !important;
            }
            .resume-editor-actions { display: none !important; }
          }
        \`}</style>
      </div>
    )
  }

  return (
    <form onSubmit={generate} noValidate>
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 18 }}>
        <div style={{ marginBottom: 18 }}>
          <h2 style={{ margin: '0 0 4px', color: '#0d1f4e', fontSize: 18 }}>Create your professional resume</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: 12.5 }}>Add your details section by section. Freshers can leave work experience blank.</p>
        </div>

        <section style={formSection}>
          <h3 style={formSectionHeading}>01 · PERSONAL DETAILS</h3>
          <div style={fieldGrid}>
            <Field label="Full name" required><input style={inputStyle} value={data.fullName} onChange={e => update('fullName', e.target.value)} placeholder="Your full name" autoComplete="name" /></Field>
            <Field label="Desired job role" required><input style={inputStyle} value={data.targetRole} onChange={e => update('targetRole', e.target.value)} placeholder="e.g. Customer Support Executive" /></Field>
            <Field label="Email address"><input type="email" style={inputStyle} value={data.email} onChange={e => update('email', e.target.value)} placeholder="you@example.com" autoComplete="email" /></Field>
            <Field label="Mobile number"><input type="tel" style={inputStyle} value={data.phone} onChange={e => update('phone', e.target.value)} placeholder="+91 ..." autoComplete="tel" /></Field>
            <Field label="City / Location"><input style={inputStyle} value={data.location} onChange={e => update('location', e.target.value)} placeholder="e.g. New Delhi" autoComplete="address-level2" /></Field>
          </div>
        </section>

        <section style={formSection}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <div><h3 style={{ ...formSectionHeading, marginBottom: 3 }}>02 · EDUCATION DETAILS</h3><p style={{ color: '#64748b', fontSize: 11.5, margin: 0 }}>Add each qualification separately, starting with your highest qualification.</p></div>
            <button type="button" onClick={addEducation} style={secondaryBtn}>＋ Add education</button>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {data.education.map((item, index) => (
              <div key={item.id} style={educationCard}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
                  <strong style={{ color: '#102653', fontSize: 13 }}>Qualification {index + 1}</strong>
                  {data.education.length > 1 && <button type="button" onClick={() => removeEducation(item.id)} style={{ ...secondaryBtn, color: '#b42318', padding: '6px 10px', fontSize: 12 }}>Remove</button>}
                </div>
                <div style={fieldGrid}>
                  <Field label="Education level"><select style={inputStyle} value={item.level} onChange={e => updateEducation(item.id, 'level', e.target.value)}>{educationLevels.map(level => <option key={level}>{level}</option>)}</select></Field>
                  <Field label="Degree / Qualification" required><input style={inputStyle} value={item.qualification} onChange={e => updateEducation(item.id, 'qualification', e.target.value)} placeholder="e.g. B.Com, MBA, Class XII" /></Field>
                  <Field label="Stream / Specialisation"><input style={inputStyle} value={item.specialization} onChange={e => updateEducation(item.id, 'specialization', e.target.value)} placeholder="e.g. Commerce, Finance, Computer Science" /></Field>
                  <Field label="School / College / University"><input style={inputStyle} value={item.institution} onChange={e => updateEducation(item.id, 'institution', e.target.value)} placeholder="Institution name" /></Field>
                  <Field label="Board / University"><input style={inputStyle} value={item.board} onChange={e => updateEducation(item.id, 'board', e.target.value)} placeholder="e.g. CBSE, ICSE, Delhi University" /></Field>
                  <Field label="Passing year"><input style={inputStyle} value={item.passingYear} onChange={e => updateEducation(item.id, 'passingYear', e.target.value)} placeholder="e.g. 2024" inputMode="numeric" /></Field>
                  <Field label="Percentage / CGPA (optional)"><input style={inputStyle} value={item.grade} onChange={e => updateEducation(item.id, 'grade', e.target.value)} placeholder="e.g. 78% or 8.2 CGPA" /></Field>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={formSection}>
          <h3 style={formSectionHeading}>03 · SKILLS & EXPERIENCE</h3>
          <div style={{ display: 'grid', gap: 13 }}>
            <Field label="Skills (separate with commas)"><input style={inputStyle} value={data.skills} onChange={e => update('skills', e.target.value)} placeholder="e.g. MS Excel, communication, sales, typing" /></Field>
            <Field label="Work experience (optional)"><textarea style={{ ...inputStyle, minHeight: 88, resize: 'vertical' }} value={data.experience} onChange={e => update('experience', e.target.value)} placeholder={"One item per line: Job title — Company — Dates; key responsibility or achievement."} /></Field>
          </div>
        </section>

        <section style={formSection}>
          <h3 style={formSectionHeading}>04 · ADDITIONAL INFORMATION</h3>
          <div style={{ display: 'grid', gap: 13 }}>
            <Field label="Projects (optional)"><textarea style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} value={data.projects} onChange={e => update('projects', e.target.value)} placeholder={"One project per line: Project name — what you built or achieved."} /></Field>
            <Field label="Certifications & achievements (optional)"><textarea style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} value={data.certifications} onChange={e => update('certifications', e.target.value)} placeholder={"One item per line: Certificate, issuing organisation or achievement."} /></Field>
          </div>
        </section>

        {error && <p role="alert" style={{ color: '#be123c', fontSize: 12.5, margin: '12px 0 0' }}>{error}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 17 }}>
          <button type="submit" style={primaryBtn}>Preview my resume →</button>
          <span style={{ color: '#64748b', fontSize: 11.5 }}>Free · No account required · No upload</span>
        </div>
      </div>
      <p style={{ color: '#64748b', fontSize: 11.5, lineHeight: 1.6, margin: '11px 2px 0' }}>
        Your details stay in this browser session. Noble Job does not save or upload them through this resume maker. Review your resume for accuracy before sharing it.
      </p>
    </form>
  )
}

const fieldGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,220px),1fr))', gap: 13 }
const formSection = { borderTop: '1px solid #e2e8f0', paddingTop: 16, marginTop: 17 }
const formSectionHeading = { color: '#1847d4', fontSize: 11, letterSpacing: '.08em', margin: '0 0 12px', fontWeight: 850 }
const educationCard = { border: '1px solid #dbe3ef', background: '#f8faff', borderRadius: 11, padding: 14 }
const sectionStyle = { marginBottom: 19, breakInside: 'avoid' as const }
const sectionHeading = { color: '#1847d4', fontSize: 10.5, letterSpacing: '.09em', margin: '0 0 8px', fontWeight: 800 }
const paragraphStyle = { color: '#334155', fontSize: 12.5, lineHeight: 1.65, margin: '3px 0', whiteSpace: 'pre-line' as const }
