/** The four resume designs offered to candidates. */
export type TemplateKey = 'executive' | 'modern' | 'corporate' | 'creative'

export interface TemplateInfo {
  key: TemplateKey
  name: string
  description: string
  defaultTheme: string
  photo: boolean
}

export const TEMPLATES: readonly TemplateInfo[] = [
  { key: 'executive', name: 'Premium Executive', description: 'Dark sidebar, serif headings', defaultTheme: 'navy', photo: true },
  { key: 'modern', name: 'Modern Professional', description: 'Icons and timeline', defaultTheme: 'brown', photo: true },
  { key: 'corporate', name: 'Corporate ATS', description: 'Single column, no photo', defaultTheme: 'navy', photo: false },
  { key: 'creative', name: 'Creative Professional', description: 'Colour header, two columns', defaultTheme: 'purple', photo: true },
]

export interface Photo {
  /** Data URL held in memory only; never uploaded. */
  src: string
  shape: 'circle' | 'square'
  zoom: number
  /** Vertical focus, 0 (top) to 100 (bottom). */
  focus: number
}

export const templateInfo = (key: TemplateKey) => TEMPLATES.find(t => t.key === key) ?? TEMPLATES[0]
