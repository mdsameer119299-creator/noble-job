/**
 * Career objective and professional summary writer. It runs on the device, without any AI service.
 * Facts come only from what was entered; the rest states what the candidate wants to do, never a claim about them.
 * Several wordings are offered in three styles; the candidate picks one, edits it or writes their own.
 */
import { educationView, filledEntries, filledExperience, orderedEducation, primaryKind, splitLines, summaryHeading } from './content'
import { durationWords, parseDate, totalExperience } from './duration'
import { skillNames } from './entries'
import { latestFirst, roleFor, toPresent } from './generate'
import type { ExperienceRecord, ResumeData } from './model'
import { aimOf, industryInSentence, joinNatural, strengthsOf } from './phrases'
import { classifyRole, roleByKey, seniorityOf } from './roles'

export { primaryKind, summaryHeading }

const t = (s: string) => s.trim()

function article(word: string): string {
  // Letters said one by one: "an HR Executive", "an M.Com", but "a UI Designer".
  if (/^[FHLMNRSX](\.|[A-Z]{1,3}\b)/.test(word)) return 'an'
  if (/^U[A-Z]/.test(word) || /^(uni|use|eu)/i.test(word)) return 'a'
  return /^[aeiou]/i.test(word) ? 'an' : 'a'
}
const a = (word: string) => `${article(word)} ${word}`
const bare = (s: string) => t(s).replace(/\.$/, '')
/** Company names keep the full stop of "Ltd." and "Co.". */
const firm = (s: string) => (/\b(Ltd|Co|Inc)\.$/i.test(t(s)) ? t(s) : bare(s))
const sentence = (s: string) => `${s.replace(/\.$/, '')}.`

/** A qualification above school level. School results have their own section and add little to an objective. */
function qualification(data: ResumeData, currentYear: number) {
  const top = orderedEducation(data)[0]
  if (!top || top.level === 'secondary' || top.level === 'senior') return null
  const title = educationView(top, currentYear).title.replace(' — ', ' in ')
  return title ? { title, pursuing: Number(top.year) > currentYear } : null
}

/** "from Developer to Team Lead" when dated jobs show a step up. */
function progression(jobs: ExperienceRecord[]): string {
  const order = ['trainee', 'junior', 'mid', 'senior', 'lead', 'manager']
  const dated = jobs.filter(r => t(r.title) && parseDate(r.start))
    .sort((x, y) => parseDate(x.start)!.index - parseDate(y.start)!.index)
  if (dated.length < 2) return ''
  const [first, last] = [dated[0], dated[dated.length - 1]]
  return order.indexOf(seniorityOf(last.title)) > order.indexOf(seniorityOf(first.title))
    ? `from ${t(first.title)} to ${t(last.title)}` : ''
}

/** "Plan" -> "planning": only verbs that need more than adding -ing. */
const GERUND: Record<string, string> = {
  plan: 'planning', set: 'setting', scan: 'scanning', control: 'controlling', patrol: 'patrolling', label: 'labelling',
  oversee: 'overseeing', run: 'running', log: 'logging',
}
const gerund = (verb: string) => GERUND[verb] ?? (/[^e]e$/.test(verb) ? `${verb.slice(0, -1)}ing` : `${verb}ing`)

const VERBS = new Set(('add allocate answer apply arrange assign assist automate bill break build carry check clean coach collect ' +
  'communicate complete conduct control coordinate create deliver demonstrate design develop diagnose document edit enter escalate ' +
  'estimate explain fix follow forecast gather give guide handle hold help improve inform inspect install investigate join keep label ' +
  'lead maintain manage mentor monitor operate optimise organise oversee patrol perform plan post prepare present proofread provide ' +
  'publish raise read receive reconcile record recruit refactor repair report research resolve respond review revise scan schedule ' +
  'secure send set share supervise support tally teach test take track train turn type unblock understand update use verify visit ' +
  'watch welcome work write file submit issue serve cook dispatch pack load count close attend book draft sell make meet').split(' '))

/** "Reconciled bank statements" -> "reconciling bank statements". Null when the line does not start with a known verb. */
function asActivity(line: string): string | null {
  const present = toPresent(bare(line))
  const [first, ...rest] = present.split(' ')
  const verb = first.toLowerCase()
  if (!VERBS.has(verb) || !rest.length) return null
  // A second verb straight after the first ("prepare and file"), or one that plainly takes an object ("and follow up").
  const tail = rest.join(' ')
    .replace(/^and ([a-z]+)\b/, (whole, v: string) => (VERBS.has(v) ? `and ${gerund(v)}` : whole))
    .replace(/ and ([a-z]+)(?= (?:up|on|with|the|a|an|any|all|their|it|them)\b)/g, (whole, v: string) => (VERBS.has(v) ? ` and ${gerund(v)}` : whole))
  return `${gerund(verb)} ${tail}`
}

/** Up to two duties the candidate confirmed, most recent job first. */
function activities(jobs: ExperienceRecord[]): string {
  const lines = jobs.flatMap(r => splitLines(r.responsibilities)).filter(l => l.length <= 90)
  const found = lines.map(asActivity).filter((l): l is string => !!l).slice(0, 2)
  return found.some(l => / and /.test(l)) ? found.join(', as well as ') : joinNatural(found)
}

function inIndustry(value: string): string {
  const name = industryInSentence(t(value)).replace(/\s+industry\.?$/i, '')
  if (!name) return ''
  return /sector$/i.test(name) ? `in the ${name}` : `in the ${name} industry`
}

const tidy = (parts: string[]) => parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/\.\.(?!\.)/g, '.')
const upper = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '')

export interface WordingGroup { label: 'Professional' | 'Simple English' | 'Short'; options: string[] }

/** Three styles, without repeating a wording. */
function styles(professional: string[][], simple: string[][], short: string[][]): WordingGroup[] {
  const seen = new Set<string>()
  const pick = (drafts: string[][]) => drafts.map(tidy).filter(text => text && !seen.has(text) && !!seen.add(text))
  return [
    { label: 'Professional', options: pick(professional) },
    { label: 'Simple English', options: pick(simple) },
    { label: 'Short', options: pick(short) },
  ]
}
const flat = (groups: WordingGroup[]) => groups.flatMap(g => g.options)

/** Career objectives. For experienced candidates they build on their work, never "begin my career". */
export function objectiveGroups(data: ResumeData, now = new Date()): WordingGroup[] {
  const jobs = latestFirst(filledExperience(data))
  const role = t(data.targetRole) || t(jobs.find(r => t(r.title))?.title ?? '')
  if (!role) return []
  const family = roleByKey(classifyRole(role))
  const aim = aimOf(family.key)
  const { mine, know, helps } = strengthsOf(skillNames(data.skills), family.skills)
  const where = inIndustry(data.industry) && ` ${inIndustry(data.industry)}`
  const post = a(role)

  if (primaryKind(data) === 'summary') {
    return styles([
      [`To take up a position as ${post}${where} where my work experience can add real value.`, `I aim to use ${mine} to ${aim}, and to take on greater responsibility as the organisation grows.`],
      [`Seeking to continue my career as ${post} in an organisation that values quality and commitment.`, `I would bring practical experience and work steadily to ${aim}.`],
      [`Looking for a responsible role as ${post}${where} that makes full use of my experience.`, `My goal is to ${aim} while I keep developing professionally.`],
    ], [
      [`I want to work in your organisation as ${post} and put my experience to good use.`, `I will use ${know} to ${aim}, and I am ready to take more responsibility.`],
      [`I am looking for a long-term job as ${post}${where}.`, `I want to use my work experience to ${aim}, keep improving my skills and grow with the organisation.`],
      [`My aim is to join a good organisation as ${post} and do my work with care.`, helps(aim)],
    ], [
      [`To work as ${post}${where}, use my practical experience and ${aim}.`],
      [`Seeking a role as ${post} with greater responsibility, where I can use ${know} and grow with the organisation.`],
      [`To bring my work experience to a growing organisation as ${post} and ${aim}.`],
    ])
  }

  const edu = qualification(data, now.getFullYear())
  const study = edu ? `${edu.pursuing ? 'Currently pursuing' : 'Having completed'} my ${edu.title}, ` : ''
  const internship = filledEntries(data.internships).find(e => t(e.title))
  const trained = internship
    ? `${/intern|trainee|apprentice/i.test(internship.title) ? 'Having worked as' : 'Having completed an internship as'} ${a(t(internship.title))}${t(internship.organisation) ? ` at ${bare(internship.organisation)}` : ''}, `
    : ''
  const aiming = [`To obtain a position as ${post}${where} where I can learn, develop professionally and contribute to the growth of the organisation.`, helps(aim)]
  const starting = [`${study}I am seeking an opportunity to begin my career as ${post} in a reputed organisation.`, `I will bring ${mine} to the role and work sincerely to ${aim}.`]

  return styles([
    ...(trained ? [[`${trained}I am now ready to take up a role as ${post}${where}.`, `I would like to build on that experience and use ${mine} to ${aim}.`]] : []),
    // A degree is worth opening with; without one the job itself comes first.
    ...(study ? [starting, aiming] : [aiming, starting]),
    [`Seeking a responsible role as ${post}${where} that offers practical experience and steady professional growth.`, `I would use ${know} to ${aim} and add value to the team.`],
    [`To build a long-term career${family.field ? ` in ${family.field}` : ''}, starting as ${post} in an organisation that values learning and commitment.`, `I am ready to take full responsibility for my work and ${aim}.`],
  ], [
    [`I want to work in your organisation as ${post} and show my abilities through sincere work.`, `I will use ${know} to ${aim}, and I am always ready to learn.`],
    [`${study}I want to start my career as ${post}${where}.`, `I will work honestly, learn from my seniors and do my best to ${aim}.`],
    [`I am looking for a chance to work as ${post} and prove myself.`, `I am ready to take responsibility and follow guidance, and I would like to put ${mine} to good use.`],
    [`My aim is to join a good organisation as ${post}, do my work with care and grow step by step.`, helps(aim)],
  ], [
    [`To begin my career as ${post}${where}, apply ${know} and grow with the organisation.`],
    [`Seeking a position as ${post} where I can learn, contribute and ${aim}.`],
    [`${study}I am looking for a role as ${post} where I can learn quickly and contribute sincerely.`],
    [`To work as ${post} in a growing organisation and ${aim} through sincere effort.`],
  ])
}

/** Professional summaries. Empty until there is at least one job. */
export function professionalGroups(data: ResumeData, now = new Date()): WordingGroup[] {
  const jobs = latestFirst(filledExperience(data))
  if (!jobs.length) return []
  const titled = jobs.filter(r => t(r.title))
  const latest = titled[0]
  const headline = latest ? t(latest.title) : 'Professional'
  const role = t(data.targetRole)
  const moving = !!role && role.toLowerCase() !== headline.toLowerCase()
  const family = roleByKey(classifyRole(role || headline))
  const aim = aimOf(family.key)
  const { mine, know, tools, soft, sentence: skilled } = strengthsOf(skillNames(data.skills), family.skills)

  const total = totalExperience(data.experience, now)
  // A total that leaves jobs out would understate it, so none is stated.
  const length = total.unknown ? '' : durationWords(total.months, total.approximate)
  const experience = `${length ? `${length} of` : 'practical'} experience`
  const fields = [...new Set(titled.map(r => roleFor(r, data).field).filter(Boolean))]
  const area = joinNatural(fields.slice(0, 2))
  const industry = inIndustry(data.industry || latest?.industry || '')
  const setting = `${area ? ` in ${area}` : ''}${industry ? ` ${area ? industry.replace(/^in /, 'within ') : industry}` : ''}`
  const at = (r: ExperienceRecord) => (t(r.company) ? ` at ${firm(r.company)}` : '')

  const employer = latest && t(latest.company) ? `${latest.current ? 'currently' : 'most recently'} with ${firm(latest.company)}` : ''
  const previous = titled[1]
  // The headline already names the latest title, so an earlier job is worth adding only when it differs.
  const earlier = previous && (previous.title !== latest?.title || previous.company !== latest?.company)
    ? sentence(`Previously worked as ${a(t(previous.title))}${at(previous)}`) : ''
  const climbed = progression(jobs)
  const path = climbed ? `Progressed ${climbed}.` : earlier
  const edu = qualification(data, now.getFullYear())
  const holds = edu ? `${edu.pursuing ? 'Currently pursuing' : 'Holds'} ${a(edu.title)}.` : ''
  const done = activities(jobs)
  const goal = moving ? `Now seeking a role as ${a(role)} to ${aim} and take on greater responsibility.`
    : `Now seeking a new opportunity to ${aim} and take on greater responsibility.`
  const target = moving ? `as ${a(role)}` : 'in this field'

  return styles([
    [sentence(`${headline} with ${experience}${setting}${employer ? `, ${employer}` : ''}`), path, skilled, holds, goal],
    [
      sentence(`${headline} with ${experience}${setting}${done ? `, including ${done}` : ''}`),
      skilled, employer && !done ? sentence(upper(employer)) : '', moving ? `Looking to contribute as ${a(role)} and ${aim}.` : `Looking to ${aim} in a growing organisation.`,
    ],
    [
      moving ? `${headline} looking to move forward as ${a(role)}.` : `${headline} looking for the next step with greater responsibility.`,
      sentence(`Brings ${experience}${setting}${tools || soft ? `, along with ${tools ? `skills in ${tools}` : `strengths in ${soft}`}` : ''}`),
      done ? `Daily work has included ${done}.` : path, holds,
    ],
    [
      sentence(`${area ? `${upper(area)} professional` : 'Working professional'}${industry ? ` ${industry}` : ''}${length ? ` with ${length} of experience` : ''}${employer ? `, ${employer}` : ''}`),
      skilled, holds, `Aims to ${aim} while continuing to grow professionally.`,
    ],
  ], [
    [
      sentence(`I have ${length ? `${length} of work` : 'practical work'} experience${latest ? `, most recently as ${a(headline)}${at(latest)}` : ''}`),
      done ? `My work has included ${done}.` : '', `I want to work in your organisation ${moving ? target : ''} and use ${know} to ${aim}.`,
    ],
    [
      latest ? `I am ${a(headline)} with ${experience}${setting}.` : `I have ${experience}${setting}.`,
      `I am ready to take responsibility, learn new methods and ${aim}.`, tools || soft ? `I would like to put ${mine} to good use.` : '',
    ],
    [
      `I am looking for a good long-term job ${target}, where I can use my ${experience}.`,
      `I will do my work with care and do my best to ${aim}.`,
    ],
  ], [
    [sentence(`${headline} with ${experience}${setting}${tools || soft ? `, ${tools ? `skilled in ${tools}` : `with strengths in ${soft}`}` : ''}`)],
    [moving ? `${headline} seeking a role as ${a(role)} to ${aim}.` : `${headline} seeking a new opportunity to ${aim}.`],
    [`${headline} with ${experience}, looking to ${tools || soft ? `apply skills in ${tools || soft} ${target}` : `contribute ${target}`}.`],
  ])
}

/** Every wording, the best general one first. */
export const objectiveOptions = (data: ResumeData, now = new Date()): string[] => flat(objectiveGroups(data, now))
export const professionalOptions = (data: ResumeData, now = new Date()): string[] => flat(professionalGroups(data, now))

export const summaryOptions = (data: ResumeData, now = new Date()): string[] =>
  primaryKind(data) === 'summary' ? professionalOptions(data, now) : objectiveOptions(data, now)

export const generateObjective = (data: ResumeData, currentYear?: number): string =>
  summaryOptions(data, currentYear ? new Date(currentYear, new Date().getMonth(), 15) : new Date())[0] ?? ''

/** What prints: the candidate's own wording, else a draft for the section that leads their resume. */
export const objectiveText = (data: ResumeData) =>
  t(data.objective) || (primaryKind(data) === 'objective' ? objectiveOptions(data)[0] ?? '' : '')
export const professionalText = (data: ResumeData) =>
  t(data.summary) || (primaryKind(data) === 'summary' ? professionalOptions(data)[0] ?? '' : '')
