'use client'

import { useState, type ChangeEvent, type ReactNode } from 'react'
import { TEMPLATES, templateInfo, type Photo, type TemplateKey } from '@/lib/resume/builder/templates'
import { THEMES, resolveTheme, type Theme } from '@/lib/resume/builder/themes'
import { cardStyle, removeBtn, secondaryBtn } from './fields'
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

const MAX_PHOTO_PX = 900

/** Read and downscale a picture entirely in the browser. */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    const fail = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')) }
    image.onerror = fail
    image.onload = () => {
      const scale = Math.min(1, MAX_PHOTO_PX / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) return fail()
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.9))
    }
    image.src = url
  })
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
  const [error, setError] = useState('')

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('Choose a JPG, PNG or WebP picture.')
    try {
      const src = await readPhoto(file)
      props.onPhoto({ src, shape: photo?.shape ?? 'circle', zoom: 1, focus: 30 })
    } catch {
      setError('That picture could not be opened. Try a different file.')
    }
  }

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
          <button type="button" style={{ ...secondaryBtn, padding: '6px 11px', fontSize: 12 }}
            disabled={colour === null} onClick={() => props.onColour(null)}>Reset to Default</button>
        </div>
        <p className="dp-hint">Using {colour === null ? `${theme.name} (template default)` : theme.name}. Very light colours are darkened so text stays readable.</p>
      </Group>

      <Group title="Photo (optional)">
        {!info.photo && <p className="dp-hint" style={{ marginTop: 0 }}>The Corporate ATS template leaves the photo off so screening software can read your resume cleanly.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <label className="dp-file">
            {photo ? 'Change photo' : 'Add photo'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
          </label>
          {photo && <button type="button" style={removeBtn} onClick={() => props.onPhoto(null)}>Remove photo</button>}
        </div>
        {photo && (
          <div style={{ display: 'grid', gap: 9, marginTop: 10 }}>
            <div role="group" aria-label="Photo shape" style={{ display: 'flex', gap: 8 }}>
              {(['circle', 'square'] as const).map(shape => (
                <button key={shape} type="button" className="dp-toggle" aria-pressed={photo.shape === shape}
                  onClick={() => props.onPhoto({ ...photo, shape })}>
                  {shape === 'circle' ? 'Circle crop' : 'Square crop'}
                </button>
              ))}
            </div>
            <label className="dp-range">Zoom
              <input type="range" min={1} max={2.5} step={0.05} value={photo.zoom}
                onChange={e => props.onPhoto({ ...photo, zoom: Number(e.target.value) })} />
            </label>
            <label className="dp-range">Move up or down
              <input type="range" min={0} max={100} step={1} value={photo.focus}
                onChange={e => props.onPhoto({ ...photo, focus: Number(e.target.value) })} />
            </label>
          </div>
        )}
        {error && <p role="alert" style={{ color: '#be123c', fontSize: 12, margin: '8px 0 0' }}>{error}</p>}
        <p className="dp-hint">Your photo stays on this device. It is not uploaded.</p>
      </Group>

      <label style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontSize: 12.5, color: '#334155', padding: '0 2px' }}>
        <input type="checkbox" checked={props.declaration} onChange={e => props.onDeclaration(e.target.checked)} />
        <span>Add a declaration and signature line at the end (common for Indian job applications).</span>
      </label>
    </div>
  )
}
