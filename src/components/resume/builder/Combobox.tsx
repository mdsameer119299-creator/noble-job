'use client'

/**
 * Searchable dropdown that also accepts the candidate's own wording (WAI-ARIA combobox).
 * With `onPick` it works as an "add to list" box: the choice is handed over and the box empties.
 */
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { inputStyle } from './fields'

export interface Group { label: string; options: string[] }

interface Row { value: string; group: string; own?: boolean }

const SHOWN = 80

function rows(groups: Group[], query: string): { list: Row[]; more: boolean } {
  const q = query.trim().toLowerCase()
  const seen = new Set<string>()
  const list: Row[] = []
  const rank = (option: string) => (!q ? 0 : option.toLowerCase().startsWith(q) ? 0 : option.toLowerCase().includes(q) ? 1 : 2)
  for (const group of groups) {
    // Searching a category name lists that category.
    const whole = !!q && group.label.toLowerCase().includes(q)
    const matches = group.options.filter(o => !q || whole || rank(o) < 2)
    for (const value of [...matches].sort((a, b) => rank(a) - rank(b))) {
      const key = value.toLowerCase()
      if (q && seen.has(key)) continue
      seen.add(key)
      list.push({ value, group: group.label })
    }
  }
  if (q) list.sort((a, b) => rank(a.value) - rank(b.value))
  // Browsing shows every category; searching keeps the list short.
  return { list: q ? list.slice(0, SHOWN) : list, more: !!q && list.length > SHOWN }
}

export function Combobox({ label, value, groups, onChange, onPick, placeholder, required, optional = !required, error, hint }: {
  label: string
  value?: string
  groups: Group[]
  onChange?: (value: string) => void
  onPick?: (value: string) => void
  placeholder?: string
  required?: boolean
  optional?: boolean
  error?: string
  hint?: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState(false)
  const [draft, setDraft] = useState('')
  const [active, setActive] = useState(-1)
  const listRef = useRef<HTMLUListElement>(null)
  const adding = !!onPick
  const text = adding ? draft : value ?? ''

  // The current value is not used as a filter until the candidate types, so reopening shows everything.
  const query = adding || typed ? text : ''
  const { list, more } = useMemo(() => (open ? rows(groups, query) : { list: [], more: false }), [open, groups, query])
  const own = query.trim()
  const items: Row[] = own && !list.some(r => r.value.toLowerCase() === own.toLowerCase())
    ? [...list, { value: own, group: '', own: true }] : list

  const close = () => { setOpen(false); setTyped(false); setActive(-1) }
  const choose = (next: string) => {
    if (onPick) { onPick(next); setDraft('') } else onChange?.(next)
    close()
  }
  const move = (to: number) => {
    setActive(to)
    listRef.current?.querySelector(`[data-index="${to}"]`)?.scrollIntoView({ block: 'nearest' })
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      if (items.length) move((active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length)
    } else if (e.key === 'Enter') {
      // Never submit the whole form from a dropdown.
      e.preventDefault()
      if (open && active >= 0 && items[active]) choose(items[active].value)
      else if (adding && own) choose(own)
      else close()
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      close()
    }
  }

  return (
    <div style={{ position: 'relative', minWidth: 0 }}>
      <label htmlFor={id} style={{ display: 'block', color: '#334155', fontSize: 12.5, fontWeight: 750, marginBottom: 5 }}>
        {label}
        {required && <span style={{ color: '#be123c' }}> *</span>}
        {optional && <span style={{ color: '#64748b', fontWeight: 500 }}> (optional)</span>}
      </label>
      <input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined} aria-invalid={!!error || undefined}
        autoComplete="off" style={{ ...inputStyle, paddingRight: 34 }} value={text} placeholder={placeholder}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={onKeyDown}
        onBlur={() => close()}
        onChange={e => {
          setTyped(true); setOpen(true); setActive(-1)
          if (adding) setDraft(e.target.value); else onChange?.(e.target.value)
        }} />
      <span aria-hidden style={{ position: 'absolute', right: 12, top: 34, color: '#64748b', pointerEvents: 'none', fontSize: 11 }}>▼</span>
      {open && (items.length > 0) && (
        <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={label}
          style={{ position: 'absolute', zIndex: 30, left: 0, right: 0, top: '100%', margin: '4px 0 0', padding: 4, listStyle: 'none', maxHeight: 280, overflowY: 'auto', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 10, boxShadow: '0 12px 28px rgba(13,31,78,0.16)' }}>
          {items.map((row, i) => (
            <li key={`${row.group}:${row.value}`} role="presentation">
              {!row.own && row.group && row.group !== items[i - 1]?.group && (
                <p aria-hidden style={{ margin: 0, padding: '8px 10px 3px', fontSize: 11.5, fontWeight: 800, color: '#64748b' }}>{row.group}</p>
              )}
              <div id={`${id}-${i}`} data-index={i} role="option" aria-selected={i === active}
                // Keep focus in the input so the click is not lost to blur.
                onMouseDown={e => e.preventDefault()} onClick={() => choose(row.value)} onMouseEnter={() => setActive(i)}
                style={{ padding: '9px 10px', borderRadius: 7, fontSize: 13.5, cursor: 'pointer', color: '#0d1f4e', background: i === active ? '#eef2ff' : 'transparent', overflowWrap: 'anywhere' }}>
                {row.own ? <span style={{ fontWeight: 700, color: '#1847d4' }}>+ Use “{row.value}” (add your own)</span> : row.value}
              </div>
            </li>
          ))}
          {more && <li role="presentation" style={{ padding: '6px 10px', fontSize: 12, color: '#64748b' }}>Keep typing to narrow the list.</li>}
        </ul>
      )}
      {hint && <p style={{ margin: '5px 0 0', fontSize: 12, color: '#64748b' }}>{hint}</p>}
      {error && <span role="alert" style={{ display: 'block', color: '#be123c', fontSize: 12, marginTop: 4 }}>{error}</span>}
    </div>
  )
}
