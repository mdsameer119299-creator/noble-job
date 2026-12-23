'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { track, AcqEvent } from '@/lib/analytics/events'
import { newCreationId, trackBuilder } from '@/lib/resume/analytics/client'
import { BuilderEvent, type BuilderEventName } from '@/lib/resume/analytics/schema'
import { candidateType, highestEducation, parseDesign, sanitizeResume } from '@/lib/resume/builder/saved'
import { dutySuggestions, missingInfo, projectIdeas, repeatedLines, skillSuggestions } from '@/lib/resume/builder/generate'
import { summaryOptions } from '@/lib/resume/builder/summary'
import { filledExperience } from '@/lib/resume/builder/content'
import { emptyResume, validateResume, type ResumeData } from '@/lib/resume/builder/model'
import { templateInfo, type Photo, type TemplateKey } from '@/lib/resume/builder/templates'
import { resolveTheme } from '@/lib/resume/builder/themes'
import { DesignPanel } from '../builder/DesignPanel'
import { EducationSection } from '../builder/EducationSection'
import { ExperienceSection, ProjectSection } from '../builder/ExperienceSection'
import { ResumeDocument } from '../builder/ResumeDocument'
import { ReviewCard } from '../builder/ReviewCard'
import { SkillChips, SummaryChoices } from '../builder/Suggestions'
import { AiAssist, type AiDrafts } from '../builder/AiAssist'
import { SaveResumeCard } from '../builder/SaveResumeCard'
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
  // Drafted locally from what has been typed; optional AI drafts are added only when a service is connected.
  const [ai, setAi] = useState<AiDrafts>({ duties: {}, summaries: [] })
  const summaries = useMemo(() => [...new Set([...summaryOptions(data), ...ai.summaries])], [data, ai])
  const duties = useMemo(() => {
    const local = dutySuggestions(data)
    for (const [id, lines] of Object.entries(ai.duties)) if (local[id]) local[id] = [...new Set([...local[id], ...lines])]
    return local
  }, [data, ai])
  // The exact content the candidate confirmed; any later change needs a new confirmation.
  const [approvedContent, setApprovedContent] = useState('')
  const content = useMemo(() => JSON.stringify(data), [data])
  const approved = approvedContent === content
  const onPageCount = useCallback((n: number) => setPages(n), [])
  const onSpare = useCallback((value: boolean) => setSpare(value), [])
  const theme = useMemo(() => resolveTheme(colour, templateInfo(template).defaultTheme), [colour, template])
  useEffect(() => { onPreviewChange?.(showPreview) }, [showPreview, onPreviewChange])

  // Anonymous usage statistics: categories only, never what was typed. One id per resume being made.
  const [savedId, setSavedId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState('')
  const creation = useRef<string | null>(null)
  const sent = useRef(new Set<string>())
  function record(event: BuilderEventName, design?: { template?: TemplateKey; colour?: string }) {
    if (!creation.current) return // editing a saved copy is not a new resume
    const context = {
      template: design?.template ?? template,
      colour: design?.colour ?? theme.id,
      education: highestEducation(data),
      candidate: candidateType(data),
    }
    const key = `${event}:${event === BuilderEvent.TEMPLATE_SELECTED ? context.template : ''}:${event === BuilderEvent.COLOUR_SELECTED ? context.colour : ''}:${event === BuilderEvent.PDF_DOWNLOADED ? context.template + context.colour : ''}`
    if (sent.current.has(key)) return
    sent.current.add(key)
    trackBuilder(event, creation.current, context)
  }

  // Count the visit, and open a saved copy when asked to (/resume/build?saved=<id>).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('saved')
    creation.current = id ? null : newCreationId()
    trackBuilder(BuilderEvent.VISIT, null)
    if (!id) return
    fetch(`/api/resume/saved/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then(async res => {
        const json = await res.json().catch(() => ({}))
        const loaded = res.ok ? sanitizeResume(json.resume?.data) : null
        const design = res.ok ? parseDesign(json.resume ?? {}) : null
        if (!loaded || !design) throw new Error(json.error || 'Saved resume not found.')
        setData(loaded)
        setTemplate(design.template)
        setColour(design.colour)
        setSavedId(id)
      })
      .catch((e: Error) => { creation.current = newCreationId(); setLoadError(e.message) })
  }, [])

  function update<K extends keyof ResumeData>(key: K, value: ResumeData[K]) {
    record(BuilderEvent.STARTED)
    setData(current => ({ ...current, [key]: value }))
  }

  function educationLeft() {
    const invalid = Object.keys(validateResume(data)).some(k => k === 'education' || k.startsWith('edu'))
    if (!invalid && highestEducation(data)) record(BuilderEvent.EDUCATION_COMPLETED)
  }

  function chooseTemplate(next: TemplateKey) {
    setTemplate(next)
    record(BuilderEvent.TEMPLATE_SELECTED, { template: next, colour: resolveTheme(colour, templateInfo(next).defaultTheme).id })
  }
  function chooseColour(next: string | null) {
    setColour(next)
    record(BuilderEvent.COLOUR_SELECTED, { colour: resolveTheme(next, templateInfo(template).defaultTheme).id })
  }
  function choosePhoto(next: Photo | null) {
    setPhoto(next)
    if (next) record(BuilderEvent.PHOTO_ADDED)
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(validateResume(data)).length) return
    track(AcqEvent.RESUME_BUILD_METHOD_SELECTED, { method: 'scratch' })
    record(BuilderEvent.STARTED)
    record(BuilderEvent.EDUCATION_COMPLETED)
    record(candidateType(data) === 'experienced' ? BuilderEvent.EXPERIENCE_ADDED : BuilderEvent.EXPERIENCE_SKIPPED)
    record(BuilderEvent.PREVIEW_GENERATED)
    record(BuilderEvent.TEMPLATE_SELECTED)
    record(BuilderEvent.COLOUR_SELECTED)
    setShowPreview(true)
    window.scrollTo({ top: 0 })
  }

  function printResume() {
    if (!approved) return
    // Counted when the print/save window is opened; browsers do not say whether a file was then saved.
    record(BuilderEvent.PDF_DOWNLOADED)
    record(BuilderEvent.COMPLETED)
    if (template !== 'corporate') record(photo ? BuilderEvent.PHOTO_ADDED : BuilderEvent.PHOTO_SKIPPED)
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
        <button type="button" onClick={printResume} disabled={!approved} style={{ ...primaryBtn, ...(approved ? {} : { opacity: 0.5, cursor: 'not-allowed' }) }}>↓ Download / Save as PDF</button>
        {!approved && <span style={{ flexBasis: '100%', color: '#5b4a2f', fontSize: 12 }}>Tick “everything on it is true” to download.</span>}
      </div>
    )
    return (
      <div className="rb-workspace">
        <div className="rb-controls" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <ReviewCard data={data} approved={approved} onApprove={ok => setApprovedContent(ok ? content : '')}
            onSummary={v => update('objective', v)} />
          {actions}
          <p style={{ color: '#64748b', fontSize: 12, margin: 0 }}>
            In the print window choose “Save as PDF”, paper size A4 and scale 100%.
          </p>
          <DesignPanel template={template} onTemplate={chooseTemplate} colour={colour} onColour={chooseColour}
            photo={photo} onPhoto={choosePhoto} declaration={data.declaration}
            onDeclaration={value => update('declaration', value)} />
          <SaveResumeCard data={data} template={template} colour={colour} savedId={savedId}
            onSaved={id => { record(BuilderEvent.SAVE_ACCEPTED); setSavedId(id) }}
            onDeclined={() => record(BuilderEvent.SAVE_DECLINED)} />
        </div>
        <div>
          <p data-testid="page-count" style={{ color: '#64748b', fontSize: 12, margin: '0 0 10px' }}>
            Live preview: {pages} A4 page{pages > 1 ? 's' : ''}. Your resume is created on your device. It is not uploaded unless you choose to save it.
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

  const text = (key: 'fullName' | 'targetRole' | 'industry' | 'email' | 'phone' | 'location' | 'skills' | 'languages' | 'interests',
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

      {loadError && <p role="alert" style={{ color: '#be123c', fontSize: 13, fontWeight: 700 }}>{loadError} You can build a new resume below.</p>}
      {savedId && <p style={{ color: '#1e3a5f', background: '#f0f5ff', borderRadius: 10, padding: '9px 12px', fontSize: 12.5 }}>You are editing a saved resume. Press Create my resume, then Save changes.</p>}

      <Section title="Personal details">
        <div style={gridStyle}>
          {text('fullName', 'Full name', 'Your full name', { required: true, autoComplete: 'name' })}
          {text('targetRole', 'Desired job role', 'e.g. Customer Support Executive', { required: true })}
          {text('industry', 'Industry you want to work in', 'e.g. retail, education, IT services')}
          {text('email', 'Email address', 'you@example.com', { type: 'email', autoComplete: 'email' })}
          {text('phone', 'Mobile number', '+91 98765 43210', { type: 'tel', autoComplete: 'tel' })}
          {text('location', 'City / Location', 'e.g. New Delhi', { autoComplete: 'address-level2' })}
        </div>
      </Section>

      <div onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) educationLeft() }}>
        <EducationSection records={data.education} errors={errors} onChange={v => update('education', v)} />
      </div>
      <ExperienceSection records={data.experience} suggestions={duties} onChange={v => update('experience', v)} />
      {repeatedLines(data).length > 0 && (
        <p role="alert" style={{ color: '#be123c', fontSize: 12.5, margin: '-6px 2px 14px' }}>
          Some lines are repeated in more than one job. Change them so each job reads differently.
        </p>
      )}

      <Section title="Skills, languages and interests" hint="Separate items with commas.">
        {text('skills', 'Skills', 'e.g. MS Excel, communication, customer service, graphic design')}
        <SkillChips value={data.skills} suggested={skillSuggestions(data)} onChange={v => update('skills', v)} />
        {text('languages', 'Languages', 'e.g. Hindi, English, Urdu')}
        {text('interests', 'Interests', 'e.g. Music, reading, travelling, football, photography, volunteering')}
      </Section>

      <ProjectSection records={data.projects} ideas={data.targetRole.trim() ? projectIdeas(data) : []} onChange={v => update('projects', v)} />

      <Section title="Certifications and awards" hint="One item per line.">
        <WritingField label="Certifications" value={data.certifications} onChange={v => update('certifications', v)} placeholder="e.g. CCC — NIELIT, 2024" />
        <WritingField label="Awards and achievements" value={data.awards} onChange={v => update('awards', v)} placeholder="e.g. First prize, district typing competition" />
      </Section>

      <Section title={`${filledExperience(data).length ? 'Professional summary' : 'Career objective'}`} hint="Drafted from what you typed. The first one is used unless you pick another or write your own. Read it before you download.">
        <SummaryChoices options={summaries} value={data.objective} onChoose={v => update('objective', v)} />
        <WritingField label="Your own wording" value={data.objective} onChange={v => update('objective', v)} placeholder="Leave blank to use the drafted text." />
      </Section>

      <AiAssist data={data} onDrafts={setAi} />

      {(data.fullName.trim() || filledExperience(data).length > 0) && missingInfo(data).length > 0 && (
        <div data-testid="missing-info" style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, marginBottom: 14, background: '#fbfcff' }}>
          <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 800, color: '#0d1f4e' }}>Details that would make your resume stronger</p>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#475569' }}>
            {missingInfo(data).slice(0, 6).map(n => <li key={n}>{n}</li>)}
          </ul>
        </div>
      )}

      {errorCount > 0 && (
        <p role="alert" style={{ color: '#be123c', fontSize: 13, fontWeight: 700 }}>
          Please fix {errorCount} highlighted field{errorCount > 1 ? 's' : ''} above.
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <button type="submit" style={primaryBtn}>Create my resume →</button>
        <span style={{ color: '#64748b', fontSize: 11.5 }}>Free · No account required</span>
      </div>
      <p style={{ color: '#64748b', fontSize: 11.5, lineHeight: 1.6, margin: '11px 2px 0' }}>
        Your details stay in this browser. Noble Job stores a copy only if you choose to save it after creating your resume.
        Refreshing or closing the page clears anything you have not saved. Review your resume for accuracy before sharing it.
      </p>
    </form>
  )
}
