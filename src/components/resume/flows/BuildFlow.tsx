'use client'

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { track, AcqEvent } from '@/lib/analytics/events'
import { newCreationId, trackBuilder } from '@/lib/resume/analytics/client'
import { BuilderEvent, type BuilderEventName } from '@/lib/resume/analytics/schema'
import { candidateType, highestEducation, parseDesign, sanitizeResume } from '@/lib/resume/builder/saved'
import { dutySuggestions, missingInfo, projectIdeas, repeatedLines } from '@/lib/resume/builder/generate'
import { clearDraft, hasContent, loadDraft, saveDraft } from '@/lib/resume/builder/draft'
import { filledExperience, primaryKind } from '@/lib/resume/builder/content'
import { emptyResume, validateResume, type ResumeData } from '@/lib/resume/builder/model'
import { templateInfo, type Photo, type TemplateKey } from '@/lib/resume/builder/templates'
import { resolveTheme } from '@/lib/resume/builder/themes'
import { DesignPanel } from '../builder/DesignPanel'
import { EducationSection } from '../builder/EducationSection'
import { ExperienceSection, ProjectSection } from '../builder/ExperienceSection'
import { ResumeDocument } from '../builder/ResumeDocument'
import { ReviewCard } from '../builder/ReviewCard'
import { EntrySection, ExtraSections } from '../builder/ExtraSections'
import { JobGoalStep } from '../builder/JobGoalStep'
import { SkillsStep } from '../builder/SkillsStep'
import { SummaryStep } from '../builder/SummaryStep'
import { AiAssist, type AiDrafts } from '../builder/AiAssist'
import { SaveResumeCard } from '../builder/SaveResumeCard'
import { Field, Section, gridStyle, inputStyle, primaryBtn, secondaryBtn } from '../builder/fields'
import '../builder/guided.css'

const STEPS = ['Job goal', 'Personal details', 'Education', 'Experience', 'Skills', 'More sections', 'Summary'] as const
const LAST = STEPS.length - 1

/** Which step shows the field an error belongs to. */
function stepOf(key: string, data: ResumeData): number {
  if (key === 'targetRole' || key === 'profile') return 0
  if (['fullName', 'email', 'phone'].includes(key)) return 1
  if (key === 'achievements') return 5
  if (key === 'experience' || data.experience.some(r => key.startsWith(`${r.id}.`))) return 3
  return 2
}

export function BuildFlow({ onPreviewChange }: { onPreviewChange?: (preview: boolean) => void }) {
  const [data, setData] = useState<ResumeData>(emptyResume)
  const [template, setTemplate] = useState<TemplateKey>('executive')
  const [colour, setColour] = useState<string | null>(null)
  // Kept in memory only: the picture is never sent anywhere.
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  // Steps the candidate has tried to leave; their errors stay visible and update live.
  const [attempted, setAttempted] = useState<number[]>([])
  const [step, setStep] = useState(0)
  const [live, setLive] = useState(false)
  // Progress stays in this tab; on the device only when asked.
  const [keep, setKeep] = useState(false)
  const [restored, setRestored] = useState(false)
  const [ready, setReady] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState(1)
  const [spare, setSpare] = useState(false)

  const problems = useCallback((value: ResumeData): Record<string, string> => ({
    ...(value.profile || filledExperience(value).length ? {} : { profile: 'Choose “I am a Fresher” or “I have Work Experience”.' }),
    ...validateResume(value),
  }), [])
  const errors = useMemo(
    () => Object.fromEntries(Object.entries(problems(data)).filter(([key]) => attempted.includes(stepOf(key, data)))),
    [attempted, data, problems])
  const errorCount = Object.keys(errors).length
  // Drafted locally from what has been typed; optional AI drafts are added only when a service is connected.
  const [ai, setAi] = useState<AiDrafts>({ duties: {}, summaries: [] })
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
  // Typing stays smooth while the preview re-measures its pages.
  const preview = useDeferredValue(data)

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
    setLive(window.matchMedia('(min-width: 1040px)').matches)
    if (!id) {
      let kept = null
      let draft = null
      try {
        kept = loadDraft(window.localStorage)
        draft = loadDraft(window.sessionStorage) ?? kept
      } catch { /* storage blocked */ }
      setKeep(!!kept)
      if (draft) {
        setData(draft.data)
        setStep(Math.min(draft.step, LAST))
        setRestored(true)
      }
      setReady(true)
      return
    }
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
        setReady(true)
      })
      .catch((e: Error) => { creation.current = newCreationId(); setLoadError(e.message); setReady(true) })
  }, [])

  useEffect(() => {
    // Not before the first restore, or an empty form would overwrite the draft. Saved copies are not drafted.
    if (!ready || savedId) return
    try {
      saveDraft(window.sessionStorage, data, step)
      if (keep) saveDraft(window.localStorage, data, step)
      else clearDraft(window.localStorage)
    } catch { /* storage blocked */ }
  }, [data, step, keep, ready, savedId])

  function startAgain() {
    if (!window.confirm('Clear everything you have typed and start again?')) return
    try {
      clearDraft(window.sessionStorage)
      clearDraft(window.localStorage)
    } catch { /* storage blocked */ }
    setData(emptyResume())
    setStep(0)
    setAttempted([])
    setRestored(false)
    setKeep(false)
    setPhoto(null)
    setAi({ duties: {}, summaries: [] })
  }

  function goTo(next: number) {
    if (step === 2 && next !== 2) educationLeft()
    setStep(next)
    top.current?.scrollIntoView({ block: 'start' })
  }

  /** Continue only when this step has nothing left to fix. */
  function next() {
    const here = Object.keys(problems(data)).filter(key => stepOf(key, data) === step)
    setAttempted(list => [...new Set([...list, step])])
    if (!here.length) goTo(step + 1)
  }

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
    // Enter in a text box moves on; only the last step creates the resume.
    if (step < LAST) return next()
    setAttempted(STEPS.map((_, i) => i))
    const wrong = Object.keys(problems(data)).map(key => stepOf(key, data))
    if (wrong.length) return goTo(Math.min(...wrong))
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
            onSummary={v => update(primaryKind(data), v)} />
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

  const text = (key: 'fullName' | 'email' | 'phone' | 'location',
    label: string, placeholder: string, props: { required?: boolean; type?: string; autoComplete?: string } = {}) => (
    <Field label={label} required={props.required} error={errors[key]}>
      <input type={props.type ?? 'text'} autoComplete={props.autoComplete} style={inputStyle} value={data[key]}
        placeholder={placeholder} onChange={e => update(key, e.target.value)} />
    </Field>
  )

  const fresher = data.profile === 'fresher'
  const experience = (
    <ExperienceSection records={data.experience} suggestions={duties} errors={errors} onChange={v => update('experience', v)}
      hint={fresher
        ? 'Optional for freshers; no empty section is shown. Add only real jobs, including part-time work.'
        : 'Add each job separately, latest first. Choose the job title and suggested duties appear for you to tick.'} />
  )
  const internships = <EntrySection kind="internships" records={data.internships} onChange={v => update('internships', v)} />
  const projects = <ProjectSection records={data.projects} ideas={data.targetRole.trim() ? projectIdeas(data) : []} onChange={v => update('projects', v)} />
  const showPreviewBeside = live && hasContent(data)

  return (
    <div className={live ? 'rb-guided rb-guided-live' : 'rb-guided'} ref={top}>
      <form onSubmit={generate} noValidate style={{ minWidth: 0 }}>
        <p style={{ margin: '0 0 10px', color: '#475569', fontSize: 12.5 }}>
          Fields marked <span style={{ color: '#be123c' }}>*</span> are required. Empty sections are left off your resume.
        </p>

        {loadError && <p role="alert" style={{ color: '#be123c', fontSize: 13, fontWeight: 700 }}>{loadError} You can build a new resume below.</p>}
        {savedId && <p style={{ color: '#1e3a5f', background: '#f0f5ff', borderRadius: 10, padding: '9px 12px', fontSize: 12.5 }}>You are editing a saved resume. Go to Summary, press Create my resume, then Save changes.</p>}
        {restored && <p role="status" style={{ color: '#1e3a5f', background: '#f0f5ff', borderRadius: 10, padding: '9px 12px', fontSize: 12.5 }}>Your earlier progress was restored. <button type="button" className="rb-link" onClick={startAgain}>Start again</button></p>}

        <nav aria-label="Resume steps" className="rb-steps">
          <p aria-live="polite">Step {step + 1} of {STEPS.length}: <strong>{STEPS[step]}</strong></p>
          <div className="rb-bar" aria-hidden="true"><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
          <ol>
            {STEPS.map((label, i) => (
              <li key={label}>
                <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => goTo(i)}>{label}</button>
              </li>
            ))}
          </ol>
        </nav>

        <div data-testid={`step-${step}`}>
          {step === 0 && (
            <>
              {errors.profile && <p role="alert" style={{ color: '#be123c', fontSize: 13, fontWeight: 700 }}>{errors.profile}</p>}
              <JobGoalStep data={data} errors={errors} update={update} />
            </>
          )}
          {step === 1 && (
            <Section title="Personal details" hint="How employers will reach you.">
              <div style={gridStyle}>
                {text('fullName', 'Full name', 'Your full name', { required: true, autoComplete: 'name' })}
                {text('email', 'Email address', 'you@example.com', { type: 'email', autoComplete: 'email' })}
                {text('phone', 'Mobile number', '+91 98765 43210', { type: 'tel', autoComplete: 'tel' })}
                {text('location', 'City / Location', 'e.g. New Delhi', { autoComplete: 'address-level2' })}
              </div>
            </Section>
          )}
          {step === 2 && <EducationSection records={data.education} errors={errors} onChange={v => update('education', v)} />}
          {step === 3 && (
            <>
              {fresher ? <>{internships}{projects}{experience}</> : <>{experience}{projects}{internships}</>}
              {repeatedLines(data).length > 0 && (
                <p role="alert" style={{ color: '#be123c', fontSize: 12.5, margin: '6px 2px 14px' }}>
                  Some lines are repeated in more than one job. Change them so each job reads differently.
                </p>
              )}
            </>
          )}
          {step === 4 && <SkillsStep data={data} update={update} />}
          {step === 5 && <ExtraSections data={data} errors={errors} update={update} />}
          {step === LAST && (
            <>
              <SummaryStep data={data} aiSummaries={ai.summaries} update={update} />
              <AiAssist data={data} onDrafts={setAi} />
              {missingInfo(data).length > 0 && (
                <div data-testid="missing-info" style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, marginBottom: 14, background: '#fbfcff' }}>
                  <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 800, color: '#0d1f4e' }}>Details that would make your resume stronger</p>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#475569' }}>
                    {missingInfo(data).slice(0, 6).map(n => <li key={n}>{n}</li>)}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {errorCount > 0 && (
          <p role="alert" style={{ color: '#be123c', fontSize: 13, fontWeight: 700 }}>
            Please fix {errorCount} highlighted field{errorCount > 1 ? 's' : ''}.
          </p>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 6 }}>
          {step > 0 && <button type="button" style={secondaryBtn} onClick={() => goTo(step - 1)}>← Back</button>}
          {step < LAST
            ? <button key="continue" type="button" style={primaryBtn} onClick={next}>Continue →</button>
            : <button key="create" type="submit" style={primaryBtn}>Create my resume →</button>}
          <button type="button" style={secondaryBtn} aria-pressed={live} onClick={() => setLive(v => !v)}>
            {live ? 'Hide live preview' : 'Show live preview'}
          </button>
          <span style={{ color: '#64748b', fontSize: 11.5 }}>Free · No account required</span>
        </div>

        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#334155', marginTop: 14 }}>
          <input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} style={{ marginTop: 3 }} />
          <span>Keep my progress on this device after I close the tab. Leave unticked on a shared computer.</span>
        </label>
        <p style={{ color: '#64748b', fontSize: 11.5, lineHeight: 1.6, margin: '8px 2px 0' }}>
          Your details stay in this browser. Noble Job stores a copy only if you choose to save it after creating your resume.
          Progress survives a page refresh and is cleared when you close the tab. Your photo is never kept.
          {hasContent(data) && <> <button type="button" className="rb-link" onClick={startAgain}>Clear and start again</button></>}
        </p>
      </form>

      {live && (
        <aside className="rb-live" aria-label="Live preview">
          <p style={{ margin: '0 0 8px', color: '#64748b', fontSize: 12 }}>Live preview. You check and download it after the last step.</p>
          {showPreviewBeside
            ? <ResumeDocument data={preview} template={template} theme={theme} photo={photo} printable={false} />
            : <p style={{ border: '1px dashed #cbd5e1', borderRadius: 12, padding: 24, color: '#64748b', fontSize: 13, textAlign: 'center' }}>Your resume appears here as you type.</p>}
        </aside>
      )}
    </div>
  )
}
