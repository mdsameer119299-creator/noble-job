'use client'

/** A list of chosen items (skills, languages, interests): search, add your own, remove, optional level. */
import { cleanName, formatEntries, parseEntries } from '@/lib/resume/builder/entries'
import { Combobox, type Group } from './Combobox'
import { cardStyle, inputStyle, secondaryBtn } from './fields'

const chip = { ...secondaryBtn, padding: '6px 11px', fontSize: 12 } as const

export function PickList({ noun, label, value, onChange, groups, levels, suggested = [], suggestedTitle, placeholder, testId }: {
  /** Singular word used in button labels, e.g. "skill". */
  noun: string
  label: string
  value: string
  onChange: (value: string) => void
  groups: Group[]
  levels?: readonly string[]
  suggested?: string[]
  suggestedTitle?: string
  placeholder: string
  testId?: string
}) {
  const chosen = parseEntries(value)
  const has = (name: string) => chosen.some(c => c.name.toLowerCase() === name.toLowerCase())
  const add = (raw: string) => {
    const name = cleanName(raw)
    if (name && !has(name)) onChange(formatEntries([...chosen, { name, level: '' }]))
  }
  const open = groups.map(g => ({ label: g.label, options: g.options.filter(o => !has(o)) })).filter(g => g.options.length)

  return (
    <div data-testid={testId} style={{ display: 'grid', gap: 8, minWidth: 0 }}>
      <Combobox label={label} groups={open} onPick={add} placeholder={placeholder} />
      {chosen.length > 0 && (
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: 0, padding: 0, listStyle: 'none' }}>
          {chosen.map(entry => (
            <li key={entry.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid #c7d2fe', background: '#f0f5ff', borderRadius: 10, padding: '4px 4px 4px 10px', fontSize: 12.5, color: '#0d1f4e', maxWidth: '100%' }}>
              <span style={{ overflowWrap: 'anywhere' }}>{entry.name}</span>
              {levels && (
                <select aria-label={`Level for ${entry.name}`} value={entry.level}
                  style={{ ...inputStyle, width: 'auto', padding: '4px 6px', fontSize: 12 }}
                  onChange={e => onChange(formatEntries(chosen.map(c => (c.name === entry.name ? { ...c, level: e.target.value } : c))))}>
                  <option value="">Level</option>
                  {levels.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              )}
              <button type="button" aria-label={`Remove ${noun} ${entry.name}`} style={{ border: 'none', background: 'transparent', color: '#be123c', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '4px 7px' }}
                onClick={() => onChange(formatEntries(chosen.filter(c => c.name !== entry.name)))}>×</button>
            </li>
          ))}
        </ul>
      )}
      {suggested.length > 0 && (
        <div data-testid={testId ? `${testId}-suggested` : undefined} style={{ ...cardStyle, background: '#fffaf0', borderColor: '#f5d9a8' }}>
          <p style={{ margin: '0 0 8px', fontSize: 12.5, fontWeight: 800, color: '#7a4a00' }}>{suggestedTitle ?? 'Suggested for your role. Add only what is true.'}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {suggested.filter(s => !has(s)).map(s => (
              <button key={s} type="button" style={chip} aria-label={`Add ${noun} ${s}`} onClick={() => add(s)}>+ {s}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
