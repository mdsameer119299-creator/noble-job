/** Words and phrases the summary writer builds its sentences from. */
import { INDUSTRIES, SOFT_SKILLS } from './options'

/**
 * What a job is for, completing "I want to …". An aim, never a claim about the candidate.
 * Keys are the role families in roles.ts.
 */
export const ROLE_AIMS: Record<string, string> = {
  digital: 'help the business reach more people online',
  banking: 'give customers accurate, prompt and secure service',
  insurance: 'guide customers clearly through their policies and claims',
  legal: 'keep legal work accurate, timely and well documented',
  datascience: 'turn data into findings that people can act on',
  testing: 'help deliver software that works reliably',
  cloudsec: 'keep systems secure, stable and available',
  clinical: 'give patients safe and attentive treatment',
  architecture: 'create spaces that are practical and pleasing to use',
  travel: 'make every journey smooth and comfortable for customers',
  publicservice: 'bring useful support to the people who need it',
  fitness: 'give every client careful, personal attention',
  management: 'help the team meet its goals on time',
  computer: 'keep records accurate, organised and up to date',
  software: 'build software that is reliable and easy to use',
  itSupport: 'keep systems running and help users promptly',
  accounts: 'keep financial records accurate and up to date',
  marketing: 'help the organisation reach and keep more customers',
  sales: 'build lasting customer relationships and support business growth',
  support: 'resolve customer queries politely and promptly',
  hr: 'support employees and a smooth hiring process',
  teaching: 'help every student learn with confidence',
  design: 'create designs that are clear, useful and attractive',
  civil: 'support safe, timely and good-quality site work',
  mechanical: 'support safe, efficient and good-quality production',
  electrical: 'carry out electrical work safely and correctly',
  health: 'give patients safe, kind and attentive care',
  lab: 'keep laboratory and pharmacy work accurate and safe',
  reception: 'give every visitor a polite and helpful welcome',
  logistics: 'keep stock and deliveries accurate and on time',
  driver: 'complete every trip safely and on time',
  retail: 'give every customer a pleasant shopping experience',
  security: 'keep people and property safe',
  hospitality: 'give every guest warm and attentive service',
  content: 'create content that is clear, accurate and useful to readers',
  analyst: 'support better decisions with clear and accurate analysis',
  admin: 'support smooth and well-organised office operations',
  engineering: 'support safe, reliable and practical engineering work',
}
export const GENERAL_AIM = 'support the daily work of the organisation with care'
export const aimOf = (family: string) => ROLE_AIMS[family] ?? GENERAL_AIM

const SOFT = new Set(SOFT_SKILLS.map(s => s.toLowerCase()))
export const isSoft = (skill: string) => SOFT.has(skill.toLowerCase())

/** Skills made only of everyday words; anything else may be a product or a short form and keeps its capitals. */
const EVERYDAY = new Set(('access accounting accounts active activity adaptability and appointment assessment attention bank basic basics billing bookkeeping ' +
  'budgeting business calls campaign care cash cataloguing circuit classroom cleaning client coaching communication community compliance computer ' +
  'confidentiality content contract control cooking coordination copywriting counselling creativity critical customer customers data debugging decision ' +
  'deep delivery design detail detailing diagrams digital direct discipline documentation drafting drawings driving editing electrical email employee ' +
  'entry estimation etiquette fault field file filing finding first follow-up financial front general guest handling hardware hiring housekeeping hygiene ' +
  'in infection inspection interview inventory invoicing itinerary keeping keyword knowledge layout lead leadership learning lesson listening loan ' +
  'local machine maintenance making management manual market marketing material media mobilisation monitoring navigation negotiation networking ' +
  'office of online operation operations order organisation packing patience patient planning policy practices presentation preventive problem ' +
  'processing procurement product production project proofreading public punctuality purchase quality quantity reading reconciliation record records recruitment ' +
  'relationship report reporting research review room route safe safety sales scheduling scripting selection service servicing site skills social ' +
  'software solving space speaking stakeholder standards statistics stock storytelling supervision support surveying target teaching team teamwork technical ' +
  'telephone telecalling testing the thinking time to tools tracking training troubleshooting typing typography vendor vigilance visualisation wiring work working ' +
  'writing written').split(' '))

/** "Email Handling" reads as "email handling" in a sentence; "Tally" and "MS Excel" keep their capitals. */
export function inSentence(skill: string): string {
  const words = skill.split(' ')
  return words.every(w => EVERYDAY.has(w.toLowerCase())) ? skill.toLowerCase() : skill
}

export function joinNatural(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

const LISTED = new Set(INDUSTRIES)
/** "Accounting & Audit" reads as "accounting and audit". An industry the candidate typed keeps its spelling. */
export const industryInSentence = (name: string) => (LISTED.has(name)
  ? name.replace(/&/g, 'and').split(' ').map(w => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ')
  : name)

export interface Strengths {
  tools: string
  soft: string
  /** "my skills in MS Office, email handling and communication", or a plain phrase when no skill is entered. */
  mine: string
  /** "my knowledge of MS Office and email handling": shorter, and worded differently. */
  know: string
  /** "Skilled in MS Office, with strengths in communication." Empty without skills. */
  sentence: string
  /** "My skills in MS Office, together with communication, will help me …". */
  helps: (aim: string) => string
}

/** The candidate's own skills, those that suit the role first. Nothing is added to them. */
export function strengthsOf(skills: string[], roleSkills: string[]): Strengths {
  const suited = new Set(roleSkills.map(s => s.toLowerCase()))
  const ranked = [...skills.filter(s => suited.has(s.toLowerCase())), ...skills.filter(s => !suited.has(s.toLowerCase()))]
  // Whole sentences typed as a skill would break the wording.
  const usable = ranked.filter(s => s.split(' ').length <= 4)
  const hard = usable.filter(s => !isSoft(s)).slice(0, 3).map(inSentence)
  const people = usable.filter(isSoft).slice(0, 2).map(s => inSentence(s).replace(/ skills$/, ''))
  const [tools, soft] = [joinNatural(hard), joinNatural(people)]
  const all = joinNatural([...hard.slice(0, people.length ? 2 : 3), ...people])
  const mine = all ? `my skills in ${all}` : 'my knowledge and abilities'
  return {
    tools, soft, mine,
    know: tools ? `my knowledge of ${tools}` : mine,
    sentence: tools ? `Skilled in ${tools}${soft ? `, with strengths in ${soft}` : ''}.` : soft ? `Strengths include ${soft}.` : '',
    helps: aim => (tools && soft ? `My skills in ${tools}, together with ${soft}, will help me ${aim}.` : `My ${mine.slice(3)} will help me ${aim}.`),
  }
}
