'use client'

import {
  emptyExperience, emptyProject, type ExperienceRecord, type ProjectRecord,
} from '@/lib/resume/builder/model'
import { AchievementPrompts, DutySuggestions, ProjectIdeas } from './Suggestions'
import { Field, Section, WritingField, cardStyle, gridStyle, inputStyle, removeBtn, secondaryBtn } from './fields'

export function ExperienceSection({ records, suggestions, onChange }: {
  records: ExperienceRecord[]; suggestions: Record<string, string[]>; onChange: (records: ExperienceRecord[]) => void
}) {
  const patch = (id: string, over: Partial<ExperienceRecord>) => onChange(records.map(r => (r.id === id ? { ...r, ...over } : r)))

  return (
    <Section title="Work experience" hint="Freshers can skip this; no empty section is shown. Did an internship? Add it with “Intern” in the job title. Type the job title and suggested duties appear for you to tick.">
      {records.map((record, index) => (
        <fieldset key={record.id} data-testid="experience-record" style={{ ...cardStyle, margin: 0, minWidth: 0 }}>
          <legend style={{ fontSize: 12.5, fontWeight: 800, color: '#0d1f4e', padding: '0 6px' }}>Job {index + 1}</legend>
          <div style={gridStyle}>
            <Field label="Job title"><input style={inputStyle} value={record.title} placeholder="e.g. Sales Executive" onChange={e => patch(record.id, { title: e.target.value })} /></Field>
            <Field label="Company name"><input style={inputStyle} value={record.company} placeholder="e.g. ABC Company" onChange={e => patch(record.id, { company: e.target.value })} /></Field>
            <Field label="Start date"><input style={inputStyle} value={record.start} placeholder="e.g. Jun 2022" onChange={e => patch(record.id, { start: e.target.value })} /></Field>
            <Field label="End date"><input style={{ ...inputStyle, background: record.current ? '#f1f5f9' : '#fff' }} value={record.current ? 'Present' : record.end} readOnly={record.current} placeholder="e.g. Mar 2025" onChange={e => patch(record.id, { end: e.target.value })} /></Field>
            <Field label="Duration, if you do not know the dates"><input style={inputStyle} value={record.duration} placeholder="e.g. 3 years" onChange={e => patch(record.id, { duration: e.target.value })} /></Field>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, color: '#334155', margin: '10px 0' }}>
            <input type="checkbox" checked={record.current} onChange={e => patch(record.id, { current: e.target.checked })} /> I currently work here
          </label>
          <div style={{ display: 'grid', gap: 12 }}>
            <DutySuggestions record={record} lines={suggestions[record.id] ?? []} onChange={v => patch(record.id, { responsibilities: v })} />
            <WritingField label="Responsibilities" value={record.responsibilities} onChange={v => patch(record.id, { responsibilities: v })}
              placeholder={'One per line. Rough notes are fine, e.g.\nhandling customer calls'} />
            <AchievementPrompts title={record.title} />
            <WritingField label="Achievements" value={record.achievements} onChange={v => patch(record.id, { achievements: v })}
              placeholder="e.g. Recognised as employee of the month." />
          </div>
          <button type="button" style={{ ...removeBtn, marginTop: 10 }} aria-label={`Remove job ${index + 1}`} onClick={() => onChange(records.filter(r => r.id !== record.id))}>Remove</button>
        </fieldset>
      ))}
      <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => onChange([...records, emptyExperience()])}>+ Add work experience</button>
    </Section>
  )
}

export function ProjectSection({ records, ideas, onChange }: {
  records: ProjectRecord[]; ideas: string[]; onChange: (records: ProjectRecord[]) => void
}) {
  const patch = (id: string, over: Partial<ProjectRecord>) => onChange(records.map(r => (r.id === id ? { ...r, ...over } : r)))

  return (
    <Section title="Projects" hint="Optional. College, training or work projects.">
      {records.map((record, index) => (
        <fieldset key={record.id} style={{ ...cardStyle, margin: 0, minWidth: 0 }}>
          <legend style={{ fontSize: 12.5, fontWeight: 800, color: '#0d1f4e', padding: '0 6px' }}>Project {index + 1}</legend>
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label="Project name"><input style={inputStyle} value={record.name} placeholder="e.g. Library record system" onChange={e => patch(record.id, { name: e.target.value })} /></Field>
            <WritingField label="What you did" value={record.details} onChange={v => patch(record.id, { details: v })} placeholder="e.g. Created an Excel sheet to track book issues and returns." />
          </div>
          <button type="button" style={{ ...removeBtn, marginTop: 10 }} aria-label={`Remove project ${index + 1}`} onClick={() => onChange(records.filter(r => r.id !== record.id))}>Remove</button>
        </fieldset>
      ))}
      <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => onChange([...records, emptyProject()])}>+ Add project</button>
      <ProjectIdeas ideas={ideas} onAdd={idea => onChange([...records, { ...emptyProject(), ...idea }])} />
    </Section>
  )
}
