'use client'

/** Step 1: fresher or experienced, and the job the whole resume is written for. */
import { suggestTitles } from '@/lib/resume/builder/generate'
import { JOB_CATEGORIES } from '@/lib/resume/builder/jobTitles'
import type { Profile, ResumeData } from '@/lib/resume/builder/model'
import { CAREER_LEVELS, EMPLOYMENT_TYPES, INDUSTRIES, WORK_MODES } from '@/lib/resume/builder/options'
import { Combobox } from './Combobox'
import { Field, Section, cardStyle, gridStyle, inputStyle, secondaryBtn } from './fields'

export const TITLE_GROUPS = JOB_CATEGORIES.map(c => ({ label: c.name, options: c.titles }))
const INDUSTRY_GROUPS = [{ label: 'Industries', options: INDUSTRIES }]
const MAX_OTHER = 3

const PROFILES: { value: Exclude<Profile, ''>; title: string; note: string }[] = [
  { value: 'fresher', title: 'I am a Fresher', note: 'Education, projects and internships come first.' },
  { value: 'experienced', title: 'I have Work Experience', note: 'Your jobs and responsibilities come first.' },
]

export function JobGoalStep({ data, errors, update }: {
  data: ResumeData
  errors: Record<string, string>
  update: <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void
}) {
  const ideas = suggestTitles(data)
  const select = (key: 'careerLevel' | 'employmentPreference' | 'workPreference', label: string, options: string[]) => (
    <Field label={label}>
      <select style={inputStyle} value={data[key]} onChange={e => update(key, e.target.value)}>
        <option value="">Select</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </Field>
  )

  return (
    <>
      <fieldset style={{ border: 'none', margin: '0 0 14px', padding: 0 }}>
        <legend style={{ color: '#0d1f4e', fontSize: 17, fontWeight: 800, marginBottom: 8 }}>Which describes you?</legend>
        <div style={gridStyle}>
          {PROFILES.map(p => (
            <label key={p.value} style={{ ...cardStyle, display: 'flex', gap: 12, alignItems: 'center', minHeight: 62, cursor: 'pointer', border: `2px solid ${data.profile === p.value ? '#1847d4' : '#cbd5e1'}`, background: data.profile === p.value ? '#eef2ff' : '#fff' }}>
              <input type="radio" name="profile" checked={data.profile === p.value} style={{ width: 22, height: 22, flex: 'none' }}
                onChange={() => {
                  update('profile', p.value)
                  if (p.value === 'fresher' && !data.careerLevel) update('careerLevel', 'Fresher')
                  if (p.value === 'experienced' && data.careerLevel === 'Fresher') update('careerLevel', '')
                }} />
              <span>
                <span style={{ display: 'block', fontWeight: 800, color: '#0d1f4e', fontSize: 16.5 }}>{p.title}</span>
                <span style={{ display: 'block', color: '#64748b', fontSize: 13 }}>{p.note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Section title="The job you want" hint="Each choice here appears under your name. Your summary, skills and duties are suggested for this job.">
        <Combobox label="Desired job role" required value={data.targetRole} groups={TITLE_GROUPS} error={errors.targetRole}
          onChange={v => update('targetRole', v)} placeholder="Search or type, e.g. Accountant"
          hint="Search by title or category. If yours is not listed, type it in full." />
        {ideas.length > 0 && (
          <div data-testid="title-ideas">
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#64748b' }}>Based on what you have entered:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ideas.map(title => (
                <button key={title} type="button" style={{ ...secondaryBtn, padding: '6px 12px', fontSize: 13 }}
                  onClick={() => (data.targetRole.trim()
                    ? update('otherRoles', [...new Set([...data.otherRoles, title])].slice(0, MAX_OTHER))
                    : update('targetRole', title))}>
                  {data.targetRole.trim() ? `+ Also ${title}` : title}
                </button>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'grid', gap: 8 }}>
          {data.otherRoles.length < MAX_OTHER && (
            <Combobox label="Other job titles you would also take" groups={TITLE_GROUPS} placeholder="Add up to three"
              onPick={title => update('otherRoles', [...new Set([...data.otherRoles, title.trim()])].filter(Boolean))} />
          )}
          {data.otherRoles.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {data.otherRoles.map(title => (
                <button key={title} type="button" aria-label={`Remove job title ${title}`} style={{ ...secondaryBtn, padding: '6px 12px', fontSize: 13, background: '#f0f5ff', color: '#0d1f4e' }}
                  onClick={() => update('otherRoles', data.otherRoles.filter(r => r !== title))}>{title} ×</button>
              ))}
            </div>
          )}
        </div>
        <div style={gridStyle}>
          <Combobox label="Industry" value={data.industry} groups={INDUSTRY_GROUPS} onChange={v => update('industry', v)} placeholder="Search or type" />
          {select('careerLevel', 'Career level', CAREER_LEVELS)}
          {select('employmentPreference', 'Employment preference', EMPLOYMENT_TYPES)}
          {select('workPreference', 'Work preference', WORK_MODES)}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#334155' }}>
          <input type="checkbox" checked={data.showPreferences} onChange={e => update('showPreferences', e.target.checked)} style={{ marginTop: 3 }} />
          <span>Show these job choices under my name on the resume (untick to leave them off)</span>
        </label>
      </Section>
    </>
  )
}
