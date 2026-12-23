/**
 * Rule-based writing help. Runs entirely in the browser — no AI service and no
 * network call. It only corrects and rephrases what the candidate typed; it
 * never adds employers, dates, duties or achievements.
 */

const SPELLING: Record<string, string> = {
  acheive: 'achieve', acheived: 'achieved', acheivement: 'achievement', accomodation: 'accommodation',
  acount: 'account', acounting: 'accounting', adress: 'address', analisis: 'analysis', assistent: 'assistant',
  calender: 'calendar', cashiar: 'cashier', clints: 'clients', colage: 'college', comunication: 'communication',
  communiction: 'communication', compny: 'company', complains: 'complaints', computr: 'computer',
  coustomer: 'customer', costumer: 'customer', custmer: 'customer', cutomer: 'customer', databse: 'database',
  definately: 'definitely', deparment: 'department', developement: 'development', enquiries: 'enquiries',
  enviroment: 'environment', excell: 'Excel', experiance: 'experience', experince: 'experience',
  expirience: 'experience', handeled: 'handled', handaled: 'handled', maintainance: 'maintenance',
  maintenence: 'maintenance', managment: 'management', manger: 'manager', mangement: 'management',
  marketting: 'marketing', occured: 'occurred', oprator: 'operator', oprations: 'operations',
  organisaton: 'organisation', recieve: 'receive', recieved: 'received', recpetion: 'reception',
  refference: 'reference', responsable: 'responsible', responsiblity: 'responsibility',
  responsibilty: 'responsibility', saleman: 'salesman', seperate: 'separate', sucessful: 'successful',
  succesful: 'successful', technicle: 'technical', teh: 'the', untill: 'until', writting: 'writing',
}

/** Shorthand expanded only by the professional rewrite. */
const ABBREVIATIONS: [RegExp, string][] = [
  [/\bexp\b\.?/gi, 'experience'],
  [/\byrs?\b\.?/gi, 'years'],
  [/\bmgmt\b\.?/gi, 'management'],
  [/\bdept\b\.?/gi, 'department'],
  [/\bw\/(?=\s|\w)/gi, 'with '],
]

const GERUND: Record<string, string> = {
  making: 'Prepared', preparing: 'Prepared', doing: 'Carried out', handling: 'Handled', managing: 'Managed',
  maintaining: 'Maintained', teaching: 'Taught', selling: 'Sold', checking: 'Checked', updating: 'Updated',
  answering: 'Answered', entering: 'Entered',
}

const PROPER: [RegExp, string][] = [
  [/\bms[\s-]?excel\b/gi, 'MS Excel'],
  [/\bms[\s-]?word\b/gi, 'MS Word'],
  [/\bms[\s-]?office\b/gi, 'MS Office'],
  [/\bexcel\b(?=\s+(sheets?|reports?|formulas?))/gi, 'Excel'],
  [/\btally\b(?=\s+(erp|prime|software|entries))/gi, 'Tally'],
]

const NUMBER_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

const matchCase = (from: string, to: string) =>
  from[0] === from[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to

const capitalise = (s: string) => s.replace(/^([^A-Za-z0-9]*)([a-z])/, (_, lead, ch) => lead + ch.toUpperCase())

function mapLines(text: string, fn: (line: string) => string): string {
  return text.split('\n').map(line => (line.trim() ? fn(line.trim()) : '')).join('\n').trim()
}

function fixSpelling(line: string): string {
  return line.replace(/\b[A-Za-z]+\b/g, word => {
    const fix = SPELLING[word.toLowerCase()]
    return fix ? matchCase(word, fix) : word
  })
}

/** Spelling and grammar only; wording is left as the candidate wrote it. */
export function correctText(text: string): string {
  return mapLines(text, line => {
    let out = fixSpelling(line)
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/([,;])(?=[A-Za-z])/g, '$1 ')
      .replace(/\bi\b(?!\.)/g, 'I')
      .replace(/\b(the|a|an|and|of|to|in|for|with)\s+\1\b/gi, '$1')
    for (const [pattern, value] of PROPER) out = out.replace(pattern, value)
    return capitalise(out)
  })
}

/** Spelling and grammar plus more formal phrasing of the same facts. */
export function professionalRewrite(text: string): string {
  return mapLines(text, line => {
    let out = fixSpelling(line)
    for (const [pattern, value] of ABBREVIATIONS) out = out.replace(pattern, value)

    out = out
      .replace(/^(?:i\s+(?:am|was|have been)\s+)?responsible\s+for\s+/i, 'Responsible for ')
      .replace(/^i\s+(?:have\s+)?(?=(?:worked|handled|managed|prepared|maintained|created|made|did|assisted|helped|supported|sold|trained|led|handle|manage|prepare|maintain|assist|support|work)\b)/i, '')
      .replace(/^my\s+(?:work|job|duty|duties)\s+(?:is|was|were|are|included|includes)\s+(?:to\s+)?/i, 'Duties included ')
      .replace(/^did\s+/i, 'Carried out ')
      // Rough notes often start with an -ing verb: "making daily report" reads better as "Prepared daily report".
      .replace(/^(making|preparing|doing|handling|managing|maintaining|teaching|selling|checking|updating|answering|entering)\b/i,
        verb => GERUND[verb.toLowerCase()])
      .replace(/\b(\d{1,2})\s*(\+)?\s*years?\s+(?:of\s+)?experience\b/i, (_, n, plus) => {
        const count = Number(n)
        const word = plus ? `More than ${NUMBER_WORDS[count]?.toLowerCase() ?? n}` : (NUMBER_WORDS[count] ?? n)
        return `${word} ${count === 1 && !plus ? 'year' : 'years'} of experience`
      })
      .replace(/\bexperience\s+(?:in|of|on)\s+computers?(?=\s*(?:[.,;]|$))/i, 'experience in computer operations')

    out = correctText(out)
    // Full sentences get a full stop; short labels do not.
    if (out.split(/\s+/).length >= 4 && !/[.!?:]$/.test(out)) out += '.'
    return out
  })
}

export interface Suggestion { kind: 'correction' | 'rewrite'; label: string; text: string }

export function suggestions(text: string): Suggestion[] {
  const original = text.trim()
  if (!original) return []
  const corrected = correctText(original)
  const rewritten = professionalRewrite(original)
  const out: Suggestion[] = []
  if (corrected !== original) out.push({ kind: 'correction', label: 'Spelling and grammar', text: corrected })
  if (rewritten !== original && rewritten !== corrected) {
    out.push({ kind: 'rewrite', label: 'Professional wording', text: rewritten })
  }
  return out
}
