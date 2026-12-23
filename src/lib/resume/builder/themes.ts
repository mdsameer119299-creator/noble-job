/**
 * Resume colour themes. Every theme (including a custom one) is built so text
 * stays readable on screen, on paper and in black and white.
 */
export interface Theme {
  id: string
  name: string
  /** Sidebar and header background; white text sits on it. */
  dark: string
  /** Headings, icons and rules on white or on the tint. */
  accent: string
  /** Accent used on the dark background. */
  onDark: string
  /** Very light background for tinted columns. */
  tint: string
}

export const THEMES: readonly Theme[] = [
  { id: 'navy', name: 'Navy Blue', dark: '#13294b', accent: '#1f4e8c', onDark: '#7fd4d0', tint: '#eef3fa' },
  { id: 'royal', name: 'Royal Blue', dark: '#1e3a8a', accent: '#1d4ed8', onDark: '#c7d7ff', tint: '#eef2ff' },
  { id: 'teal', name: 'Teal', dark: '#0f4c4f', accent: '#0f6e72', onDark: '#9be3df', tint: '#ecf7f7' },
  { id: 'burgundy', name: 'Burgundy', dark: '#5c1a2b', accent: '#86213a', onDark: '#f3c1cb', tint: '#faf0f2' },
  { id: 'forest', name: 'Forest Green', dark: '#1e3d2b', accent: '#2d5f3f', onDark: '#b9dfc2', tint: '#eff6f1' },
  { id: 'emerald', name: 'Emerald', dark: '#064e3b', accent: '#047857', onDark: '#a7f3d0', tint: '#ecfdf5' },
  { id: 'charcoal', name: 'Charcoal', dark: '#2b2f36', accent: '#3f4754', onDark: '#d5dae1', tint: '#f2f3f5' },
  { id: 'blackgold', name: 'Black and Gold', dark: '#141414', accent: '#755709', onDark: '#d9b45a', tint: '#faf6ea' },
  { id: 'brown', name: 'Brown and Beige', dark: '#4a342a', accent: '#7a4e2d', onDark: '#ead9bd', tint: '#f6f0e6' },
  { id: 'purple', name: 'Purple', dark: '#3b2167', accent: '#6b3fa0', onDark: '#dcc8f5', tint: '#f4effb' },
  { id: 'maroon', name: 'Maroon', dark: '#4a0f14', accent: '#800000', onDark: '#f2c4c4', tint: '#faefef' },
  { id: 'slate', name: 'Slate Grey', dark: '#334155', accent: '#475569', onDark: '#dbe3ec', tint: '#f1f5f9' },
]

type RGB = [number, number, number]

const parse = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = (rgb: RGB) => `#${rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`
const mix = (a: string, b: string, amount: number) => {
  const [x, y] = [parse(a), parse(b)]
  return toHex([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * amount) as RGB)
}

/** WCAG relative-luminance contrast ratio. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = parse(hex).map(c => {
      const s = c / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}

/** Move `colour` towards `target` until `ok` passes. */
function shift(colour: string, target: string, ok: (c: string) => boolean): string {
  for (let i = 0; i <= 20; i++) {
    const next = mix(colour, target, i / 20)
    if (ok(next)) return next
  }
  return target
}

/** Build a readable theme from any picked colour. */
export function customTheme(hex: string): Theme {
  const picked = /^#[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : THEMES[0].accent
  const tint = mix(picked, '#ffffff', 0.93)
  const accent = shift(picked, '#000000', c => contrast(c, '#ffffff') >= 5 && contrast(c, tint) >= 4.5)
  const dark = shift(accent, '#000000', c => contrast(c, '#ffffff') >= 8.5)
  const onDark = shift(picked, '#ffffff', c => contrast(c, dark) >= 5)
  return { id: 'custom', name: 'Custom colour', dark, accent, onDark, tint }
}

/** `choice` is a theme id, a custom `#rrggbb`, or null for the template default. */
export function resolveTheme(choice: string | null, fallbackId: string): Theme {
  if (choice?.startsWith('#')) return customTheme(choice)
  return THEMES.find(t => t.id === choice) ?? THEMES.find(t => t.id === fallbackId) ?? THEMES[0]
}
