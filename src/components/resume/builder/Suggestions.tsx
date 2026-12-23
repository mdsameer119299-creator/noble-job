'use client'

/** Suggested content. Nothing here is on the resume until the candidate ticks, adds or chooses it. */
import { splitLines, splitList } from '@/lib/resume/builder/content'
import { achievementPrompts, normaliseLine, toPresent } from '@/lib/resume/builder/generate'
import type { ExperienceRecord, ProjectRecord } from '@/lib/resume/builder/model'
import { cardStyle, secondaryBtn } from './fields'

const box = { ...cardStyle, background: '#fffaf0', borderColor: '#f5d9a8' } as const
const heading = { margin: '0 0 4px', fontSize: 12.5, fontWeight: 800, color: '#7a4a00' } as const
const note = { margin: '0 0 8px', fontSize: 12, color: '#5b4a2f' } as const
const chip = { ...secondaryBtn, padding: '5px 10px', fontSize: 12 } as const
const wrap = { display: 'flex', flexWrap: 'wrap', gap: 6 } as const

export function DutySuggestions({ record, lines, onChange }: {
  record: ExperienceRecord; lines: string[]; onChange: (responsibilities: string) => void
}) {
  if (!record.title.trim()) return null
  const typed = splitLines(record.responsibilities)
  const forms = (line: string) => [normaliseLine(line), normaliseLine(toPresent(line))]
  const has = (line: string) => typed.some(t => forms(line).includes(normaliseLine(t)))
  const toggle = (line: string, on: boolean) => onChange(
    (on ? [...typed, line] : typed.filter(t => !forms(line).includes(normaliseLine(t)))).join('\n'))

  return (
    <div data-testid="duty-suggestions" style={box}>
      <p style={heading}>Suggested duties for {record.title.trim()}</p>
      {lines.length ? (
        <>
          <p style={note}>Not on your resume yet. Tick only the work you really did; it moves into Responsibilities, where you can change the wording.</p>
          <div style={{ display: 'grid', gap: 6 }}>
            {lines.map(line => (
              <label key={line} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, color: '#0d1f4e' }}>
                <input type="checkbox" checked={has(line)} onChange={e => toggle(line, e.target.checked)} style={{ marginTop: 3 }} />
                <span>{line}</span>
              </label>
            ))}
          </div>
        </>
      ) : (
        <p style={{ ...note, margin: 0 }}>No further suggestions that differ from your other jobs. Write what was different about this one, in your own words.</p>
      )}
    </div>
  )
}

export function AchievementPrompts({ title }: { title: string }) {
  if (!title.trim()) return null
  return (
    <p style={{ margin: '0 0 -6px', fontSize: 12, color: '#64748b' }}>
      To help you remember: {achievementPrompts(title).join(' ')} Write only what really happened.
    </p>
  )
}

export function SkillChips({ value, suggested, onChange }: { value: string; suggested: string[]; onChange: (skills: string) => void }) {
  const current = splitList(value)
  return (
    <div data-testid="skill-suggestions" style={{ display: 'grid', gap: 8 }}>
      {current.length > 0 && (
        <div style={wrap}>
          {current.map(skill => (
            <button key={skill} type="button" style={{ ...chip, color: '#0d1f4e', background: '#f0f5ff' }} aria-label={`Remove skill ${skill}`}
              onClick={() => onChange(current.filter(s => s !== skill).join(', '))}>{skill} ×</button>
          ))}
        </div>
      )}
      {suggested.length > 0 && (
        <div style={box}>
          <p style={heading}>Suggested skills and keywords</p>
          <p style={note}>Add only the ones you actually have.</p>
          <div style={wrap}>
            {suggested.map(skill => (
              <button key={skill} type="button" style={chip} aria-label={`Add skill ${skill}`}
                onClick={() => onChange([...current, skill].join(', '))}>+ {skill}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function ProjectIdeas({ ideas, onAdd }: { ideas: string[]; onAdd: (project: Pick<ProjectRecord, 'name'>) => void }) {
  if (!ideas.length) return null
  return (
    <div data-testid="project-ideas" style={box}>
      <p style={heading}>Project ideas (examples, not on your resume)</p>
      <p style={note}>Add one only if you have really done it, then describe your own work.</p>
      <div style={{ display: 'grid', gap: 6 }}>
        {ideas.map(name => (
          <div key={name} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 13, color: '#0d1f4e' }}>
            <span>{name}</span>
            <button type="button" style={chip} onClick={() => onAdd({ name })}>I have done this, add it</button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SummaryChoices({ options, value, onChoose }: { options: string[]; value: string; onChoose: (text: string) => void }) {
  if (!options.length) return null
  const using = value.trim() || options[0]
  return (
    <div data-testid="summary-options" style={{ display: 'grid', gap: 8 }}>
      {options.map((text, i) => {
        const chosen = using === text
        return (
          <div key={text} style={{ ...cardStyle, background: chosen ? '#f0f5ff' : '#fff', borderColor: chosen ? '#1847d4' : '#e2e8f0' }}>
            <p style={{ margin: '0 0 8px', fontSize: 13, color: '#0d1f4e', overflowWrap: 'anywhere' }}>{text}</p>
            <button type="button" style={chip} aria-pressed={chosen} onClick={() => onChoose(i ? text : '')}>
              {chosen ? '✓ On your resume' : 'Use this wording'}
            </button>
          </div>
        )
      })}
    </div>
  )
}
