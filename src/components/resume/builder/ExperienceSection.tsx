'use client'

import {
  emptyExperience, emptyProject, type ExperienceRecord, type ProjectRecord,
} from '@/lib/resume/builder/model'
import { DEPARTMENTS, EMPLOYMENT_TYPES, INDUSTRIES, SENIORITY_LEVELS } from '@/lib/resume/builder/options'
import { Combobox } from './Combobox'
import { TITLE_GROUPS } from './JobGoalStep'
import { AchievementPrompts, DutySuggestions, ProjectIdeas } from './Suggestions'
import { Field, Section, WritingField, cardStyle, gridStyle, inputStyle, removeBtn, secondaryBtn } from './fields'

const INDUSTRY_GROUPS = [{ label: 'Industries', options: INDUSTRIES }]
const DEPARTMENT_GROUPS = [{ label: 'Departments', options: DEPARTMENTS }]

export function ExperienceSection({ records, suggestions, errors, hint, onChange }: {
  records: ExperienceRecord[]; suggestions: Record<string, string[]>; errors: Record<string, string>; hint: string
  onChange: (records: ExperienceRecord[]) => void
}) {
  const patch = (id: string, over: Partial<ExperienceRecord>) => onChange(records.map(r => (r.id === id ? { ...r, ...over } : r)))

  return (
    <Section title="Work experience" hint={hint}>
      {records.map((record, index) => (
        <fieldset key={record.id} data-testid="experience-record" style={{ ...cardStyle, margin: 0, minWidth: 0 }}>
          <legend style={{ fontSize: 12.5, fontWeight: 800, color: '#0d1f4e', padding: '0 6px' }}>Job {index + 1}</legend>
          <div style={gridStyle}>
            <Combobox label="Job title" value={record.title} groups={TITLE_GROUPS} placeholder="Search or type, e.g. Sales Executive" onChange={v => patch(record.id, { title: v })} />
            <Field label="Company name"><input style={inputStyle} value={record.company} placeholder="e.g. ABC Company" onChange={e => patch(record.id, { company: e.target.value })} /></Field>
            <Combobox label="Industry of the company" value={record.industry} groups={INDUSTRY_GROUPS} placeholder="Search or type" onChange={v => patch(record.id, { industry: v })} />
            <Combobox label="Department" value={record.department} groups={DEPARTMENT_GROUPS} placeholder="Search or type" onChange={v => patch(record.id, { department: v })} />
            {([['employmentType', 'Employment type', EMPLOYMENT_TYPES], ['seniority', 'Seniority level', SENIORITY_LEVELS]] as const).map(([key, label, options]) => (
              <Field key={key} label={label}>
                <select style={inputStyle} value={record[key]} onChange={e => patch(record.id, { [key]: e.target.value })}>
                  <option value="">Select</option>
                  {options.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </Field>
            ))}
            <Field label="Start date"><input style={inputStyle} value={record.start} placeholder="e.g. Jun 2022" onChange={e => patch(record.id, { start: e.target.value })} /></Field>
            <Field label="End date" error={errors[`${record.id}.end`]}><input style={{ ...inputStyle, background: record.current ? '#f1f5f9' : '#fff' }} value={record.current ? 'Present' : record.end} readOnly={record.current} placeholder="e.g. Mar 2025" onChange={e => patch(record.id, { end: e.target.value })} /></Field>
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
            {errors[`${record.id}.achievements`] && <p role="alert" style={{ color: '#be123c', fontSize: 12, margin: 0 }}>{errors[`${record.id}.achievements`]}</p>}
          </div>
          <button type="button" style={{ ...removeBtn, marginTop: 10 }} aria-label={`Remove job ${index + 1}`} onClick={() => onChange(records.filter(r => r.id !== record.id))}>Remove</button>
        </fieldset>
      ))}
      {errors.experience && <p role="alert" style={{ color: '#be123c', fontSize: 12.5, margin: 0 }}>{errors.experience}</p>}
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
