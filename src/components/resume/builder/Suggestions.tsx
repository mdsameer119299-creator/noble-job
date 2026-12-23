'use client'

/** Suggested content. Nothing here is on the resume until the candidate ticks, adds or chooses it. */
import { useEffect, useState } from 'react'
import { Sparkles, Undo2 } from 'lucide-react'
import { splitLines } from '@/lib/resume/builder/content'
import { achievementPrompts, normaliseLine, toPresent } from '@/lib/resume/builder/generate'
import type { ExperienceRecord, ProjectRecord } from '@/lib/resume/builder/model'
import type { WordingGroup } from '@/lib/resume/builder/summary'
import { bigBtn, cardStyle, secondaryBtn } from './fields'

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

const STYLE_NOTES: Record<WordingGroup['label'], string> = {
  Professional: 'Formal, for offices and companies.',
  'Simple English': 'Easy words, in your own voice.',
  Short: 'One line, when space is tight.',
}

/** Shows text appearing word by word. At once for people who prefer less motion. */
function Typed({ text }: { text: string }) {
  const [count, setCount] = useState(0)
  const words = text.split(' ')
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setCount(Infinity)
    setCount(0)
    const timer = window.setInterval(() => setCount(n => n + 1), 45)
    return () => window.clearInterval(timer)
  }, [text])
  const done = count >= words.length
  return (
    <p data-testid="written" style={{ position: 'relative', margin: 0, fontSize: 14.5, lineHeight: 1.6, color: '#0d1f4e', overflowWrap: 'anywhere' }}>
      <span aria-hidden="true">{done ? text : `${words.slice(0, count).join(' ')} ▌`}</span>
      {/* Read out once, in full, not word by word. */}
      <span className="rb-sr" role="status">{text}</span>
    </p>
  )
}

/**
 * Writes a new wording at a press, in the style chosen, and lists others to pick from.
 * `auto` marks the section that leads the resume, where the first draft is used until another is chosen.
 */
export function SummaryChoices({ kind, groups, value, auto, onChoose, onEdit }: {
  kind: 'summary' | 'objective'; groups: WordingGroup[]; value: string; auto: boolean
  onChoose: (text: string) => void; onEdit: () => void
}) {
  const all = groups.flatMap(g => g.options)
  const using = value.trim() || (auto ? all[0] ?? '' : '')
  const [style, setStyle] = useState(() => Math.max(0, groups.findIndex(g => g.options.includes(using))))
  const [page, setPage] = useState(0)
  const [written, setWritten] = useState('')
  // The candidate's own words, kept so that a new wording never loses them.
  const [mine, setMine] = useState('')
  if (!all.length) return null

  const noun = kind === 'summary' ? 'summary' : 'objective'
  const options = (groups[style] ?? groups[0]).options
  const pages = Math.ceil(options.length / PER_PAGE)
  const start = (page % pages) * PER_PAGE
  // The last page borrows from the first so there are always three to compare.
  const shown = Array.from({ length: Math.min(PER_PAGE, options.length) }, (_, i) => options[(start + i) % options.length])

  function choose(text: string) {
    if (value.trim() && !all.includes(value.trim())) setMine(value)
    onChoose(auto && text === all[0] ? '' : text)
  }
  function write() {
    const next = options[(options.indexOf(using) + 1) % options.length]
    setWritten(next)
    setPage(Math.floor(options.indexOf(next) / PER_PAGE))
    choose(next)
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div data-testid={`${kind}-writer`} style={{ ...cardStyle, background: '#f0f5ff', border: '2px solid #1847d4', display: 'grid', gap: 10 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0d1f4e' }}>Let us write it for you</p>
        <div role="group" aria-label="Writing style" style={wrap}>
          {groups.map((g, i) => (
            <button key={g.label} type="button" className="rb-style" aria-pressed={i === style}
              onClick={() => { setStyle(i); setPage(0); setWritten('') }}>{g.label}</button>
          ))}
        </div>
        <p style={{ margin: 0, fontSize: 12.5, color: '#475569' }}>{STYLE_NOTES[(groups[style] ?? groups[0]).label]}</p>
        <button type="button" style={{ ...bigBtn, justifySelf: 'start' }} onClick={write}>
          <Sparkles size={20} aria-hidden="true" />{written ? 'Write another one' : `Write my ${noun}`}
        </button>
        {written && using === written && <Typed text={written} />}
        {mine && value !== mine && (
          <button type="button" style={{ ...secondaryBtn, justifySelf: 'start' }} onClick={() => { onChoose(mine); setMine(''); setWritten('') }}>
            <Undo2 size={16} aria-hidden="true" />Bring back my own words
          </button>
        )}
        <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>
          Written from the job, skills and experience you filled in. It goes on your resume straight away, and you can change any word below.
        </p>
      </div>

      <p style={{ margin: '4px 0 0', fontSize: 13.5, fontWeight: 800, color: '#0d1f4e' }}>Or choose one yourself</p>
      <div data-testid={`${kind}-options`} style={{ display: 'grid', gap: 8 }}>
        {shown.map(text => {
          const chosen = using === text
          return (
            <div key={text} style={{ ...cardStyle, background: chosen ? '#f0f5ff' : '#fff', borderColor: chosen ? '#1847d4' : '#e2e8f0' }}>
              <p style={{ margin: '0 0 8px', fontSize: 14, lineHeight: 1.55, color: '#0d1f4e', overflowWrap: 'anywhere' }}>{text}</p>
              <div style={wrap}>
                <button type="button" style={chip} aria-pressed={chosen} onClick={() => { setWritten(''); choose(text) }}>
                  {chosen ? '✓ On your resume' : 'Use this wording'}
                </button>
                <button type="button" style={chip} onClick={() => { setWritten(''); if (value.trim() && !all.includes(value.trim())) setMine(value); onChoose(text); onEdit() }}>Edit this wording</button>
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
