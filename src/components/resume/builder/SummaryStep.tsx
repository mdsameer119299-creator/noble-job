'use client'

/** Career objective and professional summary, as separate sections. */
import { useRef, useState } from 'react'
import type { ResumeData } from '@/lib/resume/builder/model'
import { objectiveGroups, primaryKind, professionalGroups } from '@/lib/resume/builder/summary'
import { SummaryChoices } from './Suggestions'
import { Section, WritingField, cardStyle, secondaryBtn } from './fields'

const COPY = {
  summary: { title: 'Professional summary', add: '+ Add a professional summary', about: 'Two or three lines on your experience and strengths.' },
  objective: { title: 'Career objective', add: '+ Add a career objective', about: 'One or two lines on the job you are aiming for.' },
}

export function SummaryStep({ data, aiSummaries, update }: {
  data: ResumeData; aiSummaries: string[]
  update: <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void
}) {
  const primary = primaryKind(data)
  const other = primary === 'summary' ? 'objective' : 'summary'
  const [opened, setOpened] = useState(false)
  const own = useRef<HTMLDivElement>(null)
  const groups = { summary: professionalGroups(data), objective: objectiveGroups(data) }
  if (groups[primary].length) {
    const [first, ...rest] = groups[primary]
    groups[primary] = [{ ...first, options: [...new Set([...first.options, ...aiSummaries])] }, ...rest]
  }
  /** Take the candidate to the box where the wording can be changed. */
  const edit = (kind: string) => requestAnimationFrame(() => {
    const box = own.current?.querySelector<HTMLTextAreaElement>(`[data-own="${kind}"] textarea`)
    box?.focus({ preventScroll: true })
    box?.scrollIntoView({ block: 'center' })
  })
  // A professional summary needs at least one job to describe.
  const offerOther = other === 'objective' || groups.summary.length > 0 || !!data.summary.trim()

  const block = (kind: 'summary' | 'objective', auto: boolean) => (
    <Section title={COPY[kind].title} hint={auto
      ? `${COPY[kind].about} One is already on your resume. Press the button for a different one.`
      : `${COPY[kind].about} Optional: it appears only if you choose or write one.`}>
      <SummaryChoices kind={kind} groups={groups[kind]} value={data[kind]} auto={auto} onChoose={v => update(kind, v)} onEdit={() => edit(kind)} />
      <div data-own={kind}>
        <WritingField label={`Change it, or write your own ${COPY[kind].title.toLowerCase()}`} value={data[kind]} onChange={v => update(kind, v)}
          placeholder={auto ? 'Leave blank to use the wording written for you.' : 'Write here, or choose a wording above.'} />
      </div>
      {!auto && (
        <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => { update(kind, ''); setOpened(false) }}>Remove this section</button>
      )}
    </Section>
  )

  return (
    <div ref={own}>
      {groups[primary].length === 0 && (
        <p style={{ ...cardStyle, fontSize: 13, margin: '0 0 12px' }}>
          Add your {primary === 'summary' ? 'work experience' : 'desired job role'} and drafts will appear here.
        </p>
      )}
      {block(primary, true)}
      {offerOther && (opened || data[other].trim()
        ? block(other, false)
        : <button type="button" style={{ ...secondaryBtn, marginBottom: 14 }} onClick={() => setOpened(true)}>{COPY[other].add}</button>)}
    </div>
  )
}
