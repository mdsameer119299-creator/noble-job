/**
 * Skills and languages stay one comma-separated text field, so saved and older resumes keep working.
 * A chosen level is written after the name: "Hindi (Native)".
 */
import { splitList } from './content'

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const
export const LANGUAGE_LEVELS = ['Basic', 'Conversational', 'Professional', 'Fluent', 'Native'] as const

const LEVELS = new Set<string>([...SKILL_LEVELS, ...LANGUAGE_LEVELS])

export interface Entry { name: string; level: string }

export function parseEntries(value: string): Entry[] {
  return splitList(value).map(item => {
    const match = /^(.*?)\s*\(([^()]+)\)$/.exec(item)
    return match && match[1] && LEVELS.has(match[2]) ? { name: match[1], level: match[2] } : { name: item, level: '' }
  })
}

export const formatEntry = ({ name, level }: Entry) => (level ? `${name} (${level})` : name)
export const formatEntries = (entries: Entry[]) => entries.map(formatEntry).join(', ')

/** Names only, without levels. */
export const skillNames = (value: string) => parseEntries(value).map(e => e.name)

/** A comma inside a custom entry would split it in two. */
export const cleanName = (name: string) => name.replace(/[,;\n•]+/g, ' ').replace(/\s+/g, ' ').trim()
