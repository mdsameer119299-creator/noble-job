import { EDUCATION_LEVELS } from '@/lib/resume/builder/model'
import { TEMPLATES } from '@/lib/resume/builder/templates'
import { THEMES } from '@/lib/resume/builder/themes'

const table = (pairs: [string, string][]) => {
  const map = new Map(pairs)
  return (key: string) => map.get(key) ?? key.charAt(0).toUpperCase() + key.slice(1)
}

export const templateName = table(TEMPLATES.map(t => [t.key, t.name]))
export const colourName = table([...THEMES.map(t => [t.id, t.name] as [string, string]), ['custom', 'Custom colour']])
export const swatch = (id: string) => THEMES.find(t => t.id === id)?.accent
export const educationName = table(EDUCATION_LEVELS.map(l => [l.value, l.label]))
export const plainName = table([])

const INDIA: Record<string, string> = {
  AN: 'Andaman and Nicobar', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh',
  CT: 'Chhattisgarh', CG: 'Chhattisgarh', DH: 'Dadra and Nagar Haveli and Daman and Diu', DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat',
  HR: 'Haryana', HP: 'Himachal Pradesh', JK: 'Jammu and Kashmir', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala', LA: 'Ladakh',
  LD: 'Lakshadweep', MP: 'Madhya Pradesh', MH: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland',
  OR: 'Odisha', OD: 'Odisha', PY: 'Puducherry', PB: 'Punjab', RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TG: 'Telangana',
  TS: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh', UT: 'Uttarakhand', UK: 'Uttarakhand', WB: 'West Bengal',
}

export function placeName(country: string, region: string | null): string {
  if (country === 'other') return 'Other places (under 5 visitors each)'
  if (country === 'unknown') return 'Unknown'
  let name = country
  try { name = new Intl.DisplayNames(['en'], { type: 'region' }).of(country) ?? country } catch { /* keep the code */ }
  if (!region) return name
  return `${(country === 'IN' && INDIA[region]) || region}, ${name}`
}
