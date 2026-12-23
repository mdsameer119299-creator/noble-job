'use client'

/** Add, adjust or remove the photo. The picture is read in the browser and never uploaded. */
import { useState, type ChangeEvent } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import type { Photo } from '@/lib/resume/builder/templates'
import { removeBtn } from './fields'
import './design-panel.css'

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

export function PhotoPicker({ photo, onPhoto, omitted }: {
  photo: Photo | null
  onPhoto: (photo: Photo | null) => void
  /** True when the chosen design leaves the photo off. */
  omitted: boolean
}) {
  const [error, setError] = useState('')

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('Choose a JPG, PNG or WebP picture.')
    try {
      const src = await readPhoto(file)
      onPhoto({ src, shape: photo?.shape ?? 'circle', zoom: 1, focus: 30 })
    } catch {
      setError('That picture could not be opened. Try a different file.')
    }
  }

  return (
    <div>
      {omitted && <p className="dp-hint" style={{ marginTop: 0 }}>The Corporate ATS template leaves the photo off so screening software can read your resume cleanly.</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        {photo && (
          <span className={`dp-mini dp-mini-${photo.shape}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt="Your chosen photo" />
          </span>
        )}
        <label className="dp-file">
          <ImagePlus size={20} aria-hidden="true" />
          {photo ? 'Change photo' : 'Add your photo'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
        </label>
        {photo && (
          <button type="button" style={removeBtn} onClick={() => onPhoto(null)}>
            <Trash2 size={17} aria-hidden="true" />Remove photo
          </button>
        )}
      </div>
      {photo && (
        <div style={{ display: 'grid', gap: 9, marginTop: 10 }}>
          <div role="group" aria-label="Photo shape" style={{ display: 'flex', gap: 8 }}>
            {(['circle', 'square'] as const).map(shape => (
              <button key={shape} type="button" className="dp-toggle" aria-pressed={photo.shape === shape}
                onClick={() => onPhoto({ ...photo, shape })}>
                {shape === 'circle' ? 'Circle crop' : 'Square crop'}
              </button>
            ))}
          </div>
          <label className="dp-range">Zoom
            <input type="range" min={1} max={2.5} step={0.05} value={photo.zoom}
              onChange={e => onPhoto({ ...photo, zoom: Number(e.target.value) })} />
          </label>
          <label className="dp-range">Move up or down
            <input type="range" min={0} max={100} step={1} value={photo.focus}
              onChange={e => onPhoto({ ...photo, focus: Number(e.target.value) })} />
          </label>
        </div>
      )}
      {error && <p role="alert" style={{ color: '#be123c', fontSize: 13, margin: '8px 0 0' }}>{error}</p>}
      <p className="dp-hint">Your photo stays on this device. It is not uploaded.</p>
    </div>
  )
}
