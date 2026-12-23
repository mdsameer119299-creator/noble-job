'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { track, AcqEvent } from '@/lib/analytics/events'
import { generateObjective } from '@/lib/resume/builder/content'
import { emptyResume, validateResume, type ResumeData } from '@/lib/resume/builder/model'
import { templateInfo, type Photo, type TemplateKey } from '@/lib/resume/builder/templates'
import { resolveTheme } from '@/lib/resume/builder/themes'
import { DesignPanel } from '../builder/DesignPanel'
import { EducationSection } from '../builder/EducationSection'
import { ExperienceSection, ProjectSection } from '../builder/ExperienceSection'
import { ResumeDocument } from '../builder/ResumeDocument'
import { Field, Section, WritingField, gridStyle, inputStyle, primaryBtn, secondaryBtn } from '../builder/fields'

export function BuildFlow({ onPreviewChange }: { onPreviewChange?: (preview: boolean) => void }) {
  const [data, setData] = useState<ResumeData>(emptyResume)
  const [template, setTemplate] = useState<TemplateKey>('executive')
  const [colour, setColour] = useState<string | null>(null)
  // Kept in memory only: the picture is never sent anywhere.
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [pages, setPages] = useState(1)
  const [spare, setSpare] = useState(false)

  // Errors appear after the first submit and then track the form live.
  const errors = useMemo(() => (submitted ? validateResume(data) : {}), [submitted, data])
  const errorCount = Object.keys(errors).length
  const autoObjective = useMemo(() => generateObjective(data), [data])
  const onPageCount = useCallback((n: number) => setPages(n), [])
  const onSpare = useCallback((value: boolean) => setSpare(value), [])
  const theme = useMemo(() => resolveTheme(colour, templateInfo(template).defaultTheme), [colour, template])
  useEffect(() => { onPreviewChange?.(showPreview) }, [showPreview, onPreviewChange])

  function update<K extends keyof ResumeData>(key: K, value: ResumeData[K]) {
    setData(current => ({ ...current, [key]: value }))
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(validateResume(data)).length) return
    track(AcqEvent.RESUME_BUILD_METHOD_SELECTED, { method: 'scratch' })
    setShowPreview(true)
    window.scrollTo({ top: 0 })
  }

  function printResume() {
    // The document title becomes the suggested PDF file name.
    const title = document.title
    document.title = `${data.fullName.trim()} - Resume`
    window.addEventListener('afterprint', () => { document.title = title }, { once: true })
    window.print()
  }

  if (showPreview) {
    const actions = (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" onClick={() => setShowPreview(false)} style={secondaryBtn}>← Edit details</button>
        <button type="button" onClick={printResume} style={primaryBtn}>↓ Download / Save as PDF</button>
      </div>
    )
    return (
      <div className="rb-workspace">
        <div className="rb-controls" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          {actions}
          <p style={{ color: '#64748b', fontSize: 12, margin: 0 }}>
            In the print window choose “Save as PDF”, paper size A4 and scale 100%.
          </p>
          <DesignPanel template={template} onTemplate={setTemplate} colour={colour} onColour={setColour}
            photo={photo} onPhoto={setPhoto} declaration={data.declaration}
            onDeclaration={value => update('declaration', value)} />
        </div>
        <div>
          <p data-testid="page-count" style={{ color: '#64748b', fontSize: 12, margin: '0 0 10px' }}>
            Live preview: {pages} A4 page{pages > 1 ? 's' : ''}. Your resume is created on your device and is not uploaded.
          </p>
          {spare && (
            <p data-testid="spare-tip" style={{ color: '#1e3a5f', background: '#f0f5ff', border: '1px solid #dbe4ff', borderRadius: 10, padding: '9px 12px', fontSize: 12, margin: '0 0 10px' }}>
              There is still room on this page. Real details such as skills, languages, a school project or a certificate will make it fuller.
            </p>
          )}
          <ResumeDocument data={data} template={template} theme={theme} photo={photo} onPageCount={onPageCount} onSpare={onSpare} />
          <div style={{ marginTop: 6 }}>{actions}</div>
        </div>
      </div>
    )
  }

  const text = (key: 'fullName' | 'targetRole' | 'email' | 'phone' | 'location' | 'skills' | 'languages' | 'interests',
    label: string, placeholder: string, props: { required?: boolean; type?: string; autoComplete?: string } = {}) => (
    <Field label={label} required={props.required} error={errors[key]}>
      <input type={props.type ?? 'text'} autoComplete={props.autoComplete} style={inputStyle} value={data[key]}
        placeholder={placeholder} onChange={e => update(key, e.target.value)} />
    </Field>
  )

  return (
    <form onSubmit={generate} noValidate>
      <p style={{ margin: '0 0 12px', color: '#475569', fontSize: 12.5 }}>
        Fields marked <span style={{ color: '#be123c' }}>*</span> are required. Empty sections are left off your resume.
      </p>

      <Section title="Personal details">
        <div style={gridStyle}>
          {text('fullName', 'Full name', 'Your full name', { required: true, autoComplete: 'name' })}
          {text('targetRole', 'Desired job role', 'e.g. Customer Support Executive', { required: true })}
          {text('email', 'Email address', 'you@example.com', { type: 'email', autoComplete: 'email' })}
          {text('phone', 'Mobile number', '+91 98765 43210', { type: 'tel', autoComplete: 'tel' })}
          {text('location', 'City / Location', 'e.g. New Delhi', { autoComplete: 'address-level2' })}
        </div>
      </Section>

      <EducationSection records={data.education} errors={errors} onChange={v => update('education', v)} />
      <ExperienceSection records={data.experience} onChange={v => update('experience', v)} />

      <Section title="Skills, languages and interests" hint="Separate items with commas.">
        {text('skills', 'Skills', 'e.g. MS Excel, communication, customer service, graphic design')}
        {text('languages', 'Languages', 'e.g. Hindi, English, Urdu')}
        {text('interests', 'Interests', 'e.g. Music, reading, travelling, football, photography, volunteering')}
      </Section>

      <ProjectSection records={data.projects} onChange={v => update('projects', v)} />

      <Section title="Certifications and awards" hint="One item per line.">
        <WritingField label="Certifications" value={data.certifications} onChange={v => update('certifications', v)} placeholder="e.g. CCC — NIELIT, 2024" />
        <WritingField label="Awards and achievements" value={data.awards} onChange={v => update('awards', v)} placeholder="e.g. First prize, district typing competition" />
      </Section>

      <Section title="Career objective / summary" hint="Written for you from your role, education, job title and skills. Leave the box empty to use it, or write your own.">
        {autoObjective && (
          <div style={{ fontSize: 13, color: '#0d1f4e', background: '#f0f5ff', borderRadius: 10, padding: 12 }}>
            <p style={{ margin: '0 0 8px', overflowWrap: 'anywhere' }}>{autoObjective}</p>
            <button type="button" style={{ ...secondaryBtn, padding: '6px 11px', fontSize: 12 }} onClick={() => update('objective', autoObjective)}>
              Edit this text
            </button>
          </div>
        )}
        <WritingField label="Your own objective" value={data.objective} onChange={v => update('objective', v)} placeholder="Leave blank to use the automatic objective." />
      </Section>

      {errorCount > 0 && (
        <p role="alert" style={{ color: '#be123c', fontSize: 13, fontWeight: 700 }}>
          Please fix {errorCount} highlighted field{errorCount > 1 ? 's' : ''} above.
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <button type="submit" style={primaryBtn}>Create my resume →</button>
        <span style={{ color: '#64748b', fontSize: 11.5 }}>Free · No account required · No upload</span>
      </div>
      <p style={{ color: '#64748b', fontSize: 11.5, lineHeight: 1.6, margin: '11px 2px 0' }}>
        Your details stay in this browser session. Noble Job does not save or upload them through this resume maker.
        Refreshing or closing the page clears them. Review your resume for accuracy before sharing it.
      </p>
    </form>
  )
}
