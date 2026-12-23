'use client'

/** Skills, languages and interests, picked from searchable lists or typed. */
import { skillSuggestions, interestSuggestions } from '@/lib/resume/builder/generate'
import { groupSkills } from '@/lib/resume/builder/content'
import { LANGUAGE_LEVELS, SKILL_LEVELS } from '@/lib/resume/builder/entries'
import type { ResumeData } from '@/lib/resume/builder/model'
import { COMMON_SKILLS, INTEREST_GROUPS, LANGUAGES, SOFT_SKILLS } from '@/lib/resume/builder/options'
import { classifyRole, roleByKey } from '@/lib/resume/builder/roles'
import { PickList } from './PickList'
import { Section } from './fields'

export function SkillsStep({ data, update }: {
  data: ResumeData; update: <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void
}) {
  const forRole = data.targetRole.trim() ? roleByKey(classifyRole(data.targetRole)).skills : []
  const groups = [
    { label: 'For your job role', options: forRole },
    { label: 'Technical skills', options: COMMON_SKILLS.filter(s => !forRole.includes(s)) },
    { label: 'Soft skills', options: SOFT_SKILLS.filter(s => !forRole.includes(s)) },
  ].filter(g => g.options.length)
  const suggested = skillSuggestions(data)

  return (
    <>
      <Section title="Skills" hint="Search, or type your own and press Enter. A level is optional.">
        <PickList noun="skill" label="Add a skill" testId="skill-picker" value={data.skills} onChange={v => update('skills', v)}
          groups={groups} levels={SKILL_LEVELS} suggested={suggested} placeholder="e.g. Tally, MS Excel, Communication"
          suggestedTitle="Suggested skills and keywords. Add only the ones you have." />
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#334155' }}>
          <input type="checkbox" checked={data.groupSkills} onChange={e => update('groupSkills', e.target.checked)} style={{ marginTop: 3 }} />
          <span>Show technical and soft skills under separate headings</span>
        </label>
        {data.groupSkills && groupSkills(data.skills).length < 2 && (
          <p style={{ margin: 0, fontSize: 12.5, color: '#475569' }}>
            The two headings appear once you have both kinds, for example “Tally” and “Communication”.
          </p>
        )}
      </Section>
      <Section title="Languages" hint="Languages you can use at work.">
        <PickList noun="language" label="Add a language" testId="language-picker" value={data.languages} onChange={v => update('languages', v)}
          groups={[{ label: 'Languages', options: LANGUAGES }]} levels={LANGUAGE_LEVELS} placeholder="e.g. Hindi" />
      </Section>
      <Section title="Interests" hint="Optional. A few real interests are better than a long list.">
        <PickList noun="interest" label="Add an interest" testId="interest-picker" value={data.interests} onChange={v => update('interests', v)}
          groups={INTEREST_GROUPS} suggested={data.targetRole.trim() ? interestSuggestions(data) : []} placeholder="Search or type your own"
          suggestedTitle="Ideas that suit your role. Nothing is added unless you tap it." />
      </Section>
    </>
  )
}
