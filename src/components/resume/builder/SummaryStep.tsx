'use client'

/** Career objective and professional summary, as separate sections. */
import { useState } from 'react'
import type { ResumeData } from '@/lib/resume/builder/model'
import { objectiveOptions, primaryKind, professionalOptions } from '@/lib/resume/builder/summary'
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
  const options = { summary: professionalOptions(data), objective: objectiveOptions(data) }
  options[primary] = [...new Set([...options[primary], ...aiSummaries])]
  // A professional summary needs at least one job to describe.
  const offerOther = other === 'objective' || options.summary.length > 0 || !!data.summary.trim()

  const block = (kind: 'summary' | 'objective', auto: boolean) => (
    <Section title={COPY[kind].title} hint={auto
      ? `${COPY[kind].about} The first draft is used unless you pick another or write your own.`
      : `${COPY[kind].about} Optional: it appears only if you choose or write one.`}>
      <SummaryChoices kind={kind} options={options[kind]} value={data[kind]} auto={auto} onChoose={v => update(kind, v)} />
      <WritingField label={`Your own ${COPY[kind].title.toLowerCase()}`} value={data[kind]} onChange={v => update(kind, v)}
        placeholder={auto ? 'Leave blank to use the drafted text.' : 'Write here, or choose a wording above.'} />
      {!auto && (
        <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => { update(kind, ''); setOpened(false) }}>Remove this section</button>
      )}
    </Section>
  )

  return (
    <>
      {options[primary].length === 0 && (
        <p style={{ ...cardStyle, fontSize: 13, margin: '0 0 12px' }}>
          Add your {primary === 'summary' ? 'work experience' : 'desired job role'} and drafts will appear here.
        </p>
      )}
      {block(primary, true)}
      {offerOther && (opened || data[other].trim()
        ? block(other, false)
        : <button type="button" style={{ ...secondaryBtn, marginBottom: 14 }} onClick={() => setOpened(true)}>{COPY[other].add}</button>)}
    </>
  )
}
