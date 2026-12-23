'use client'

import { type ReactNode } from 'react'
import { TEMPLATES, templateInfo, type Photo, type TemplateKey } from '@/lib/resume/builder/templates'
import { THEMES, resolveTheme, type Theme } from '@/lib/resume/builder/themes'
import { PhotoPicker } from './PhotoPicker'
import { cardStyle, secondaryBtn } from './fields'
import './design-panel.css'

interface Props {
  template: TemplateKey
  onTemplate: (key: TemplateKey) => void
  /** Theme id, custom `#rrggbb`, or null for the template default. */
  colour: string | null
  onColour: (choice: string | null) => void
  photo: Photo | null
  onPhoto: (photo: Photo | null) => void
  declaration: boolean
  onDeclaration: (value: boolean) => void
}

/** Small drawing of each layout in the current colours. */
function Thumb({ kind, theme }: { kind: TemplateKey; theme: Theme }) {
  return (
    <span aria-hidden className={`dp-thumb dp-thumb-${kind}`}
      style={{ '--d': theme.dark, '--a': theme.accent, '--t': theme.tint } as React.CSSProperties}>
      <i /><b /><b /><b /><b />
    </span>
  )
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset style={{ ...cardStyle, background: '#fff', margin: 0, minWidth: 0 }}>
    <legend style={{ color: '#0d1f4e', fontSize: 14, fontWeight: 800, padding: '0 4px' }}>{title}</legend>
    {children}
  </fieldset>
)

export function DesignPanel(props: Props) {
  const { template, colour, photo } = props
  const info = templateInfo(template)
  const theme = resolveTheme(colour, info.defaultTheme)

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Group title="Template">
        <div className="dp-templates">
          {TEMPLATES.map(t => (
            <button key={t.key} type="button" className="dp-template" aria-pressed={template === t.key}
              onClick={() => props.onTemplate(t.key)}>
              <Thumb kind={t.key} theme={resolveTheme(colour, t.defaultTheme)} />
              <span className="dp-name">{t.name}</span>
              <span className="dp-note">{t.description}</span>
            </button>
          ))}
        </div>
      </Group>

      <Group title="Colour">
        <div className="dp-swatches">
          {THEMES.map(t => (
            <button key={t.id} type="button" className="dp-swatch" title={t.name} aria-label={t.name}
              aria-pressed={colour !== null ? colour === t.id : info.defaultTheme === t.id}
              onClick={() => props.onColour(t.id)}
              style={{ background: t.id === 'blackgold' ? `linear-gradient(135deg, ${t.dark} 55%, ${t.onDark} 55%)`
                : t.id === 'brown' ? `linear-gradient(135deg, ${t.dark} 55%, ${t.onDark} 55%)` : t.dark }} />
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 750, color: '#334155' }}>
            <input type="color" className="dp-picker" value={colour?.startsWith('#') ? colour : theme.accent}
              onChange={e => props.onColour(e.target.value)} />
            Custom colour
          </label>
          <button type="button" style={{ ...secondaryBtn, ...(colour === null ? { opacity: 0.55, cursor: 'default' } : {}) }}
            disabled={colour === null} onClick={() => props.onColour(null)}>↺ Reset colour</button>
        </div>
        <p className="dp-hint">Using {colour === null ? `${theme.name} (template default)` : theme.name}. Very light colours are darkened so text stays readable.</p>
      </Group>

      <Group title="Photo (optional)">
        <PhotoPicker photo={photo} onPhoto={props.onPhoto} omitted={!info.photo} />
      </Group>

      <label style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: 12.5, color: '#334155', padding: '0 2px' }}>
        <input type="checkbox" checked={props.declaration} onChange={e => props.onDeclaration(e.target.checked)} />
        <span>Add a declaration and signature line at the end (common for Indian job applications).</span>
      </label>
    </div>
  )
}
