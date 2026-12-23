'use client'

/** Suggested content. Nothing here is on the resume until the candidate ticks, adds or chooses it. */
import { useState } from 'react'
import { splitLines } from '@/lib/resume/builder/content'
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

const PER_PAGE = 3

/**
 * Three wordings at a time. `auto` marks the section that leads the resume, where the first draft is used
 * until another is chosen.
 */
export function SummaryChoices({ kind, options, value, auto, onChoose }: {
  kind: 'summary' | 'objective'; options: string[]; value: string; auto: boolean; onChoose: (text: string) => void
}) {
  const [page, setPage] = useState(0)
  if (!options.length) return null
  const pages = Math.ceil(options.length / PER_PAGE)
  const start = (page % pages) * PER_PAGE
  // The last page borrows from the first so there are always three to compare.
  const shown = Array.from({ length: Math.min(PER_PAGE, options.length) }, (_, i) => options[(start + i) % options.length])
  const using = value.trim() || (auto ? options[0] : '')

  return (
    <div data-testid={`${kind}-options`} style={{ display: 'grid', gap: 8 }}>
      {shown.map(text => {
        const chosen = using === text
        return (
          <div key={text} style={{ ...cardStyle, background: chosen ? '#f0f5ff' : '#fff', borderColor: chosen ? '#1847d4' : '#e2e8f0' }}>
            <p style={{ margin: '0 0 8px', fontSize: 13, color: '#0d1f4e', overflowWrap: 'anywhere' }}>{text}</p>
            <div style={wrap}>
              <button type="button" style={chip} aria-pressed={chosen} onClick={() => onChoose(auto && text === options[0] ? '' : text)}>
                {chosen ? '✓ On your resume' : 'Use this wording'}
              </button>
              <button type="button" style={chip} onClick={() => onChoose(text)}>Edit this wording</button>
            </div>
          </div>
        )
      })}
      {pages > 1 && (
        <button type="button" style={{ ...chip, justifySelf: 'start' }} onClick={() => setPage(p => (p + 1) % pages)}>
          ↻ Show different wordings ({(page % pages) + 1} of {pages})
        </button>
      )}
    </div>
  )
}

/** Sentences with blanks the candidate fills in. Never added as they stand to a finished resume. */
export function AchievementStarters({ starters, onAdd }: { starters: string[]; onAdd: (line: string) => void }) {
  if (!starters.length) return null
  return (
    <div data-testid="achievement-starters" style={box}>
      <p style={heading}>Achievement starters</p>
      <p style={note}>Add one only if it happened, then replace each ___ with your own figure or detail.</p>
      <div style={wrap}>
        {starters.map(line => <button key={line} type="button" style={{ ...chip, textAlign: 'left' }} onClick={() => onAdd(line)}>+ {line}</button>)}
      </div>
    </div>
  )
}
