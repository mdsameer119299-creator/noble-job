'use client'

import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { track, AcqEvent } from '@/lib/analytics/events'

type EducationEntry = { id: number; level: string; qualification: string; specialization: string; institution: string; board: string; passingYear: string; grade: string }
type ResumeData = {
  fullName: string; email: string; phone: string; location: string; targetRole: string
  education: EducationEntry[]; skills: string; experience: string; projects: string
  certifications: string; languages: string; interests: string; awards: string
}
const makeEducation = (id = 1): EducationEntry => ({ id, level: 'Graduation', qualification: '', specialization: '', institution: '', board: '', passingYear: '', grade: '' })
const EMPTY: ResumeData = { fullName: '', email: '', phone: '', location: '', targetRole: '', education: [makeEducation()], skills: '', experience: '', projects: '', certifications: '', languages: '', interests: '', awards: '' }

const inputStyle = { width: '100%', boxSizing: 'border-box' as const, border: '1px solid #cbd5e1', borderRadius: 9, padding: '10px 12px', background: '#fff', color: '#0d1f4e', font: 'inherit', fontSize: 13.5, minHeight: 41 }
const labelStyle = { display: 'block', color: '#334155', fontSize: 12.5, fontWeight: 750, marginBottom: 5 }
const primaryBtn = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#1847d4', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 18px', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' } as const
const secondaryBtn = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#1847d4', border: '1px solid #cbd5e1', borderRadius: 10, padding: '10px 16px', fontWeight: 750, fontSize: 13.5, cursor: 'pointer' } as const
const educationLevels = ['10th / Secondary', '12th / Senior Secondary', 'Diploma / ITI', 'Graduation', 'Post Graduation', 'Doctorate', 'Other']
function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label style={{ display: 'block', minWidth: 0 }}><span style={labelStyle}>{label}{required ? ' *' : ''}</span>{children}</label>
}
function splitItems(value: string) { return value.split(/\n|;|•|,/g).map(line => line.trim().replace(/^[-*]\s*/, '')).filter(Boolean) }
function makeObjective(data: ResumeData, skills: string[]) {
  const role = data.targetRole.trim()
  const experience = data.experience.trim()
  const qualification = [...data.education].reverse().find(item => item.qualification.trim() || item.institution.trim() || item.board.trim() || item.passingYear.trim())
  const education = qualification ? [qualification.qualification.trim() || qualification.level, qualification.specialization].filter(Boolean).join(' in ') : ''
  const strengths = skills.slice(0, 4)
  if (experience) return [
    role ? `To contribute as a ${role}` : 'To contribute in a suitable professional role',
    education ? `drawing on my background in ${education}` : '',
    strengths.length ? `and strengths in ${strengths.join(', ')}` : '',
    'while delivering reliable results and continuing to develop professionally.'
  ].filter(Boolean).join(' ') 
  return [
    role ? `Seeking an opportunity as a ${role}` : 'Seeking an opportunity to begin my professional career',
    education ? `where I can apply my learning in ${education}` : '',
    strengths.length ? `and use my skills in ${strengths.join(', ')}` : '',
    'while learning, contributing to the team and growing professionally.'
  ].filter(Boolean).join(' ')
}
function contentLines(value: string) { return value.split(/\n|;|•/g).map(line => line.trim().replace(/^[-*]\s*/, '')).filter(Boolean) }
function professionalizeExperience(value: string) {
  let text = value.trim().replace(/\s+/g, ' ')
  text = text.replace(/\b(\d+)\s*years?\s*(?:exp|experience)\s*(?:in|of)\s*/i, '$1 years of experience in ')
    .replace(/\b(\d+)\s*years?\s+in\s+/i, '$1 years of experience in ')
    .replace(/\bexperiance\b/gi, 'experience').replace(/\bmanagment\b/gi, 'management')
    .replace(/\bcommuncation\b/gi, 'communication').replace(/\bcoustomer\b/gi, 'customer')
  if (text && !/[.!?]$/.test(text)) text += '.'
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
}

export function BuildFlow() {
  const [data, setData] = useState<ResumeData>(EMPTY)
  const [showPreview, setShowPreview] = useState(false)
  const [error, setError] = useState('')
  const [experienceSuggestion, setExperienceSuggestion] = useState('')
  const skills = useMemo(() => splitItems(data.skills), [data.skills])
  const objective = useMemo(() => makeObjective(data, skills), [data, skills])

  function update<K extends keyof Omit<ResumeData, 'education'>>(key: K, value: ResumeData[K]) {
    setData(current => ({ ...current, [key]: value }))
    if (error) setError('')
  }
  function updateEducation(id: number, key: keyof Omit<EducationEntry, 'id'>, value: string) {
    setData(current => ({ ...current, education: current.education.map(item => {
      if (item.id !== id) return item
      if (key === 'level') {
        const preset = value.startsWith('10th') ? 'Class X' : value.startsWith('12th') ? 'Class XII' : ''
        return { ...item, level: value, qualification: preset || (item.qualification === 'Class X' || item.qualification === 'Class XII' ? '' : item.qualification) }
      }
      return { ...item, [key]: value }
    }) }))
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
    const validEducation = data.education.some(item => {
      const schoolLevel = item.level.startsWith('10th') || item.level.startsWith('12th')
      return schoolLevel ? Boolean(item.board.trim() && item.passingYear.trim()) : Boolean(item.qualification.trim())
    })
    if (!data.fullName.trim() || !data.targetRole.trim() || !validEducation) {
      setError('Please enter your name, desired job role and complete at least one education record. For 10th/12th, add the board and passing year; for higher studies, add the degree or qualification.')
      return
    }
    track(AcqEvent.RESUME_BUILD_METHOD_SELECTED, { method: 'scratch' })
    setShowPreview(true)
  }
  function printResume() { window.print() }

  if (showPreview) {
    const education = data.education.filter(item => item.qualification.trim() || item.institution.trim() || item.board.trim() || item.passingYear.trim())
    const experience = contentLines(data.experience).map(professionalizeExperience)
    const projects = contentLines(data.projects)
    const certifications = contentLines(data.certifications)
    const awards = contentLines(data.awards)
    const languages = splitItems(data.languages)
    const interests = splitItems(data.interests)
    return (
      <div>
        <div className="resume-editor-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <button type="button" onClick={() => setShowPreview(false)} style={secondaryBtn}>← Edit details</button>
          <button type="button" onClick={printResume} style={primaryBtn}>↓ Download / Save as PDF</button>
        </div>
        <p className="resume-editor-actions" style={{ color: '#64748b', fontSize: 12, margin: '0 0 12px' }}>Choose “Save as PDF” in your browser’s print window. Your resume is created locally and is not uploaded.</p>
        <article className="noble-resume-print" aria-label="Professional resume preview">
          <header className="cv-banner">
            <div><h1>{data.fullName}</h1><p>{data.targetRole}</p></div>
          </header>
          <div className="cv-columns">
            <aside className="cv-sidebar">
              <section><h2>CONTACT</h2>{data.phone && <p>{data.phone}</p>}{data.email && <p className="cv-wrap">{data.email}</p>}{data.location && <p>{data.location}</p>}</section>
              {skills.length > 0 && <section><h2>KEY SKILLS</h2><ul>{skills.map((skill, i) => <li key={i}>{skill}</li>)}</ul></section>}
              {languages.length > 0 && <section><h2>LANGUAGES</h2><ul>{languages.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
              {certifications.length > 0 && <section><h2>CERTIFICATIONS</h2><ul>{certifications.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
              {awards.length > 0 && <section><h2>HONOURS & AWARDS</h2><ul>{awards.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
              {interests.length > 0 && <section><h2>INTERESTS</h2><ul>{interests.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
            </aside>
            <main className="cv-main">
              <section><h2>CAREER OBJECTIVE</h2><p>{objective}</p></section>
              <section><h2>EDUCATION</h2>{education.map(item => <div className="cv-entry" key={item.id}><div className="cv-entry-title">{item.qualification}{item.specialization ? ` — ${item.specialization}` : ''}</div>{item.institution && <p>{item.institution}</p>}{item.board && <p>{item.board}</p>}<div className="cv-entry-meta">{[item.passingYear, item.grade].filter(Boolean).join(' · ')}</div></div>)}</section>
              {experience.length > 0 && <section><h2>WORK EXPERIENCE</h2><ul className="cv-main-list">{experience.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
              {projects.length > 0 && <section><h2>PROJECTS</h2><ul className="cv-main-list">{projects.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
            </main>
          </div>
          <footer className="cv-footer">Prepared with Noble Job · Please review all details before applying.</footer>
        </article>
        <style jsx global>{`
          .noble-resume-print{background:#f7f7f5;color:#1f2933;font-family:Arial,Helvetica,sans-serif;border:1px solid #d8dee6;box-shadow:0 8px 30px rgba(15,23,42,.08);overflow:hidden;max-width:900px;margin:0 auto}
          .cv-banner{background:#4d8eaa;color:#fff;padding:30px 34px;min-height:112px;display:flex;align-items:center}
          .cv-banner h1{font-size:clamp(25px,4vw,38px);line-height:1.08;letter-spacing:.02em;margin:0 0 8px;text-transform:uppercase;font-weight:800;overflow-wrap:anywhere}
          .cv-banner p{font-size:15px;letter-spacing:.12em;text-transform:uppercase;margin:0}
          .cv-columns{display:grid;grid-template-columns:minmax(190px,29%) minmax(0,1fr)}
          .cv-sidebar{background:#263744;color:#f8fafc;padding:25px 22px}
          .cv-main{padding:27px 30px;background:#f7f7f5;min-width:0}
          .noble-resume-print section{margin:0 0 24px;break-inside:avoid}
          .noble-resume-print section h2{font-size:13px;letter-spacing:.08em;font-weight:800;margin:0 0 12px;padding-bottom:7px;border-bottom:1px solid currentColor}
          .cv-sidebar section h2{color:#fff;border-color:#91a2ac}
          .cv-sidebar p,.cv-sidebar li{font-size:12px;line-height:1.65;color:#e8eef2;overflow-wrap:anywhere}
          .cv-sidebar p{margin:0 0 7px}.cv-sidebar ul{margin:0;padding-left:17px}.cv-sidebar li{margin-bottom:5px}
          .cv-main section h2{color:#273744;border-color:#87939a}
          .cv-main p,.cv-main li{font-size:12.5px;line-height:1.7;color:#39434b}
          .cv-main p{margin:4px 0}.cv-entry{margin:0 0 17px;break-inside:avoid}
          .cv-entry-title{font-size:13px;font-weight:800;color:#263744}.cv-entry-meta{font-size:11.5px;color:#64748b;margin-top:5px}
          .cv-main-list{padding-left:18px;margin:5px 0}.cv-main-list li{margin-bottom:7px}
          .cv-wrap{overflow-wrap:anywhere}.cv-footer{padding:10px 22px;background:#eef1f2;color:#71808a;font-size:9px}
          @media(max-width:620px){.cv-columns{grid-template-columns:1fr}.cv-sidebar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 18px;padding:20px}.cv-sidebar section{margin-bottom:10px}.cv-main{padding:22px 20px}.cv-banner{padding:24px 22px}}
          @media print{
            @page{size:A4;margin:0}
            body *{visibility:hidden!important}
            .noble-resume-print,.noble-resume-print *{visibility:visible!important}
            .noble-resume-print{position:absolute!important;left:0!important;top:0!important;width:210mm!important;min-height:297mm!important;box-sizing:border-box!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;display:flex!important;flex-direction:column!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
            .cv-columns{display:grid!important;grid-template-columns:29% 71%!important;flex:1 0 auto!important;min-height:0!important}.cv-sidebar,.cv-main{min-height:100%!important}.cv-banner,.cv-sidebar,.cv-footer{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
            .resume-editor-actions{display:none!important}
          }
        `}</style>
      </div>
    )
  }

  return (
    <form onSubmit={generate} noValidate>
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 18 }}>
        <div style={{ marginBottom: 18 }}><h2 style={{ margin: '0 0 4px', color: '#0d1f4e', fontSize: 18 }}>Create your professional resume</h2><p style={{ margin: 0, color: '#64748b', fontSize: 12.5 }}>Your career objective is drafted automatically from the role, education and skills you enter. Freshers can leave work experience blank.</p></div>
        <section style={formSection}><h3 style={formSectionHeading}>01 · PERSONAL DETAILS</h3><div style={fieldGrid}>
          <Field label="Full name" required><input style={inputStyle} value={data.fullName} onChange={e => update('fullName', e.target.value)} placeholder="Your full name" autoComplete="name" /></Field>
          <Field label="Desired job role" required><input style={inputStyle} value={data.targetRole} onChange={e => update('targetRole', e.target.value)} placeholder="e.g. Graphic Designer" /></Field>
          <Field label="Email address"><input type="email" style={inputStyle} value={data.email} onChange={e => update('email', e.target.value)} placeholder="you@example.com" autoComplete="email" /></Field>
          <Field label="Mobile number"><input type="tel" style={inputStyle} value={data.phone} onChange={e => update('phone', e.target.value)} placeholder="+91 ..." autoComplete="tel" /></Field>
          <Field label="City / Location"><input style={inputStyle} value={data.location} onChange={e => update('location', e.target.value)} placeholder="e.g. New Delhi" autoComplete="address-level2" /></Field>
        </div></section>
        <section style={formSection}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}><div><h3 style={{ ...formSectionHeading, marginBottom: 3 }}>02 · EDUCATION DETAILS</h3><p style={{ color: '#64748b', fontSize: 11.5, margin: 0 }}>Add each qualification separately, starting with your highest qualification.</p></div><button type="button" onClick={addEducation} style={secondaryBtn}>＋ Add education</button></div>
          <div style={{ display: 'grid', gap: 12 }}>{data.education.map((item, index) => <div key={item.id} style={educationCard}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}><strong style={{ color: '#102653', fontSize: 13 }}>Qualification {index + 1}</strong>{data.education.length > 1 && <button type="button" onClick={() => removeEducation(item.id)} style={{ ...secondaryBtn, color: '#b42318', padding: '6px 10px', fontSize: 12 }}>Remove</button>}</div>
            <div style={fieldGrid}>
              <Field label="Education level" required><select style={inputStyle} value={item.level} onChange={e => updateEducation(item.id, 'level', e.target.value)}>{educationLevels.map(level => <option key={level}>{level}</option>)}</select></Field>
              {item.level.startsWith('10th') || item.level.startsWith('12th') ? <>
                <Field label="Qualification"><input style={{ ...inputStyle, background: '#f1f5f9', color: '#475569' }} value={item.level.startsWith('10th') ? 'Class X' : 'Class XII'} readOnly /></Field>
                <Field label="School name"><input style={inputStyle} value={item.institution} onChange={e => updateEducation(item.id, 'institution', e.target.value)} placeholder="e.g. Government Senior Secondary School" /></Field>
                <Field label="Board name" required><input style={inputStyle} value={item.board} onChange={e => updateEducation(item.id, 'board', e.target.value)} placeholder="e.g. CBSE, ICSE, State Board, NIOS" /></Field>
                <Field label="Year of passing" required><input style={inputStyle} value={item.passingYear} onChange={e => updateEducation(item.id, 'passingYear', e.target.value)} placeholder="e.g. 2024" inputMode="numeric" /></Field>
                <Field label="Percentage / CGPA (optional)"><input style={inputStyle} value={item.grade} onChange={e => updateEducation(item.id, 'grade', e.target.value)} placeholder="e.g. 78% or 8.2 CGPA" /></Field>
              </> : <>
                <Field label="Degree / Qualification" required><input style={inputStyle} value={item.qualification} onChange={e => updateEducation(item.id, 'qualification', e.target.value)} placeholder={item.level.startsWith('Diploma') ? 'e.g. Diploma in Mechanical Engineering, ITI Electrician' : item.level.startsWith('Graduation') ? 'e.g. B.A., B.Com, B.Sc., B.Tech' : item.level.startsWith('Post') ? 'e.g. M.A., M.Com, MBA, M.Tech' : item.level.startsWith('Doctorate') ? 'e.g. Ph.D. in Chemistry' : 'Enter your qualification'} /></Field>
                <Field label="Stream / Specialisation"><input style={inputStyle} value={item.specialization} onChange={e => updateEducation(item.id, 'specialization', e.target.value)} placeholder="e.g. Commerce, Finance, Computer Science" /></Field>
                <Field label={item.level.startsWith('Diploma') ? 'Institute name' : 'College / University'}><input style={inputStyle} value={item.institution} onChange={e => updateEducation(item.id, 'institution', e.target.value)} placeholder="Enter institution name" /></Field>
                <Field label={item.level.startsWith('Diploma') ? 'Board / Awarding body' : 'University / Awarding body'}><input style={inputStyle} value={item.board} onChange={e => updateEducation(item.id, 'board', e.target.value)} placeholder="e.g. University name or awarding body" /></Field>
                <Field label="Year of passing"><input style={inputStyle} value={item.passingYear} onChange={e => updateEducation(item.id, 'passingYear', e.target.value)} placeholder="e.g. 2024" inputMode="numeric" /></Field>
                <Field label="Percentage / CGPA (optional)"><input style={inputStyle} value={item.grade} onChange={e => updateEducation(item.id, 'grade', e.target.value)} placeholder="e.g. 78% or 8.2 CGPA" /></Field>
              </>
            </div>
          </div>)}</div>
        </section>
        <section style={formSection}><h3 style={formSectionHeading}>03 · SKILLS & EXPERIENCE</h3><div style={{ display: 'grid', gap: 13 }}>
          <Field label="Skills (separate with commas)"><input style={inputStyle} value={data.skills} onChange={e => update('skills', e.target.value)} placeholder="e.g. Adobe Photoshop, typography, communication" /></Field>
          <Field label="Work experience (optional)"><textarea style={{ ...inputStyle, minHeight: 88, resize: 'vertical' }} value={data.experience} onChange={e => { update('experience', e.target.value); setExperienceSuggestion(professionalizeExperience(e.target.value)) }} placeholder={"Example: 3 years experience in computer operations at ABC Company — handled data entry, reports and customer records."} /></Field>
          {experienceSuggestion && experienceSuggestion !== data.experience.trim() && <div style={{ background: '#f0f6ff', border: '1px solid #c8d9ff', borderRadius: 9, padding: 11 }}><strong style={{ display: 'block', color: '#1847d4', fontSize: 12, marginBottom: 5 }}>Suggested professional wording</strong><p style={{ color: '#334155', fontSize: 12.5, margin: '0 0 8px' }}>{experienceSuggestion}</p><button type="button" style={secondaryBtn} onClick={() => { update('experience', experienceSuggestion); setExperienceSuggestion('') }}>Use this wording</button><p style={{ color: '#64748b', fontSize: 10.5, margin: '7px 0 0' }}>Review the suggestion and add your actual company name and duties. We never invent them.</p></div>}
        </div></section>
        <section style={formSection}><h3 style={formSectionHeading}>04 · PROJECTS & ACHIEVEMENTS</h3><div style={{ display: 'grid', gap: 13 }}>
          <Field label="Projects (optional)"><textarea style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} value={data.projects} onChange={e => update('projects', e.target.value)} placeholder={"One project per line: Project name — your contribution or result."} /></Field>
          <Field label="Certifications (optional)"><textarea style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} value={data.certifications} onChange={e => update('certifications', e.target.value)} placeholder={"One certificate per line: Certificate — issuing organisation — year."} /></Field>
          <Field label="Honours & awards (optional)"><textarea style={{ ...inputStyle, minHeight: 65, resize: 'vertical' }} value={data.awards} onChange={e => update('awards', e.target.value)} placeholder="Scholarships, prizes, recognition or awards" /></Field>
        </div></section>
        <section style={formSection}><h3 style={formSectionHeading}>05 · ADDITIONAL DETAILS</h3><div style={fieldGrid}>
          <Field label="Languages (optional)"><input style={inputStyle} value={data.languages} onChange={e => update('languages', e.target.value)} placeholder="e.g. English, Hindi, Japanese" /></Field>
          <Field label="Interests (optional)"><input style={inputStyle} value={data.interests} onChange={e => update('interests', e.target.value)} placeholder="e.g. Music, reading, football, volunteering, photography" /></Field>
        </div></section>
        {error && <p role="alert" style={{ color: '#be123c', fontSize: 12.5, margin: '12px 0 0' }}>{error}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 17 }}><button type="submit" style={primaryBtn}>Preview my professional CV →</button><span style={{ color: '#64748b', fontSize: 11.5 }}>Free · No account required · No upload</span></div>
      </div>
      <p style={{ color: '#64748b', fontSize: 11.5, lineHeight: 1.6, margin: '11px 2px 0' }}>Your details stay in this browser session. Noble Job does not save or upload them through this resume maker. Review your resume for accuracy before sharing it.</p>
    </form>
  )
}

const fieldGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,220px),1fr))', gap: 13 }
const formSection = { borderTop: '1px solid #e2e8f0', paddingTop: 16, marginTop: 17 }
const formSectionHeading = { color: '#1847d4', fontSize: 11, letterSpacing: '.08em', margin: '0 0 12px', fontWeight: 850 }
const educationCard = { border: '1px solid #dbe3ef', background: '#f8faff', borderRadius: 11, padding: 14 }
