/**
 * Career objective and professional summary wordings, built only from entered facts.
 * Several wordings are offered; the candidate picks one, edits it or writes their own.
 */
import { educationView, filledEntries, filledExperience, filledProjects, orderedEducation, primaryKind, splitLines, summaryHeading } from './content'
import { durationWords, parseDate, totalExperience } from './duration'
import { skillNames } from './entries'
import { latestFirst, roleFor, toPresent } from './generate'
import type { ExperienceRecord, ResumeData } from './model'
import { classifyRole, roleByKey, seniorityOf } from './roles'

export { primaryKind, summaryHeading }

const t = (s: string) => s.trim()

function joinNatural(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

function article(word: string): string {
  if (/^[FHLMNRSX][A-Z]\b/.test(word) || /^(MBA|MCA)\b/.test(word)) return 'an'
  if (/^(uni|use|eu)/i.test(word)) return 'a'
  return /^[aeiou]/i.test(word) ? 'an' : 'a'
}
const a = (word: string) => `${article(word)} ${word}`
const bare = (s: string) => t(s).replace(/\.$/, '')
/** Company names keep the full stop of "Ltd." and "Co.". */
const firm = (s: string) => (/\b(Ltd|Co|Inc)\.$/i.test(t(s)) ? t(s) : bare(s))
const sentence = (s: string) => `${s.replace(/\.$/, '')}.`

function qualification(data: ResumeData, currentYear: number) {
  const top = orderedEducation(data)[0]
  if (!top) return null
  const title = educationView(top, currentYear).title.replace(' — ', ' in ')
  if (!title) return null
  const from = t(top.college) || t(top.university) || t(top.institute) || t(top.schoolName) || t(top.board)
  const year = Number(top.year) || 0
  return {
    title,
    text: `${title}${from ? ` (${bare(from)})` : ''}`,
    pursuing: year > currentYear,
    school: top.level === 'secondary' || top.level === 'senior',
    subject: t(top.specialisation) || t(top.stream),
  }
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
  const name = t(value).replace(/\s+industry\.?$/i, '')
  if (!name) return ''
  return /sector$/i.test(name) ? `in the ${name}` : `in the ${name} industry`
}

const clean = (drafts: string[][]) => [...new Set(drafts.map(parts => parts.filter(Boolean).join(' ').replace(/\.\.(?!\.)/g, '.')))]
const upper = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '')
const spaced = (...parts: string[]) => parts.filter(Boolean).join(' ')

/** Wordings for a career objective. For experienced candidates they state an aim, never "entry-level". */
export function objectiveOptions(data: ResumeData, now = new Date()): string[] {
  const jobs = latestFirst(filledExperience(data))
  const role = t(data.targetRole) || t(jobs.find(r => t(r.title))?.title ?? '')
  if (!role) return []
  const skills = skillNames(data.skills).slice(0, 4)
  const skillText = joinNatural(skills)
  const edu = qualification(data, now.getFullYear())
  const family = roleByKey(classifyRole(role))
  const field = family.field
  const where = inIndustry(data.industry)
  const study = edu ? (edu.pursuing ? `Currently pursuing ${edu.text}.` : `Completed ${edu.text}.`) : ''

  if (primaryKind(data) === 'summary') {
    const know = skills.length ? `Keen to use my skills in ${skillText}.` : ''
    return clean([
      [sentence(spaced(`To take up a position as ${a(role)}`, where, 'and put my experience to good use')), know],
      [sentence(spaced(`Looking for a role as ${a(role)}`, where, 'where I can take on more responsibility')), know],
      [sentence(`To grow as ${a(role)}${field ? ` by building further on my work in ${field}` : ''}`), study],
      [sentence(spaced(`Seeking to contribute as ${a(role)}`, where)), skills.length ? `Brings skills in ${skillText}.` : ''],
      [sentence(`To bring practical experience to a ${role} role and keep learning`), study],
      [sentence(spaced(`Aiming for a long-term role as ${a(role)}`, where)), know],
    ])
  }

  const aim = where ? ` ${where}` : ''
  const internship = filledEntries(data.internships)[0]
  const trained = internship && t(internship.title)
    ? sentence(`Completed an internship as ${t(internship.title)}${t(internship.organisation) ? ` at ${bare(internship.organisation)}` : ''}`)
    : ''
  const project = t(filledProjects(data)[0]?.name ?? '')
  const projectLine = project ? sentence(`Project work includes ${bare(project)}`) : ''
  return clean([
    [`Seeking an entry-level opportunity as ${a(role)}${aim}.`, study, skills.length ? `Skills include ${skillText}.` : ''],
    [
      edu ? sentence(`${edu.text} ${edu.pursuing ? 'student' : edu.school ? 'pass candidate' : 'graduate'} looking to begin a career as ${a(role)}${aim}`)
        : sentence(`Looking to begin a career as ${a(role)}${aim}`),
      skills.length ? `Brings skills in ${skillText} and is ready to learn on the job.` : 'Ready to learn on the job.',
    ],
    [
      sentence(`Career objective: to start as ${a(role)}${aim}${field ? ` and build practical experience in ${field}` : ''}`),
      study, skills.length ? `Keen to apply skills in ${skillText}.` : '',
    ],
    [
      sentence(`To begin as ${a(role)}${aim}, learn the day-to-day work thoroughly and take on responsibility step by step`),
      study, trained, skills.length ? `Comfortable with ${skillText}.` : '',
    ],
    [
      sentence(`Looking for a first opportunity as ${a(role)}${aim}`), study, trained || projectLine,
      skills.length ? `Able to contribute with ${skillText}.` : 'Willing to learn and follow instructions carefully.',
    ],
    [
      sentence(`Aspiring ${role}${aim} seeking a place to learn and contribute`), study, projectLine,
      skills.length ? `Developing skills in ${skillText}.` : '',
    ],
  ])
}

/** Wordings for a professional summary. Empty until there is at least one job. */
export function professionalOptions(data: ResumeData, now = new Date()): string[] {
  const role = t(data.targetRole)
  const jobs = latestFirst(filledExperience(data))
  if (!jobs.length) return []
  const titled = jobs.filter(r => t(r.title))
  const skills = skillNames(data.skills).slice(0, 4)
  const skillText = joinNatural(skills)
  const edu = qualification(data, now.getFullYear())

  const total = totalExperience(data.experience, now)
  // A total that leaves jobs out would understate it, so none is stated.
  const length = total.unknown ? '' : durationWords(total.months, total.approximate)
  const latest = titled[0]
  const headline = latest ? t(latest.title) : 'Professional'
  const fields = [...new Set(titled.map(r => roleFor(r, data).field).filter(Boolean))]
  const area = fields.length ? joinNatural(fields.slice(0, 2)) : ''
  const inArea = area ? ` in ${area}` : ''
  const where = inIndustry(data.industry || latest?.industry || '')
  const inWhere = where ? ` ${where}` : ''
  const at = (r: ExperienceRecord) => (t(r.company) ? ` at ${firm(r.company)}` : '')
  const previous = titled[1]
  // The headline already names the latest title, so only the employer is added here.
  const earlier = previous && (previous.title !== latest?.title || previous.company !== latest?.company)
    ? `previously ${t(previous.title)}${at(previous)}` : ''
  const current = latest && t(latest.company) ? `${latest.current ? 'Currently' : 'Most recently'} with ${firm(latest.company)}` : ''
  const history = [current, earlier].filter(Boolean).join(', ')
  const climbed = progression(jobs)
  const holds = edu ? `${edu.pursuing ? 'Currently pursuing' : 'Holds'} ${edu.text}.` : ''
  const goal = !role ? ''
    : role === headline ? 'Looking to bring this experience to a new role.' : `Seeking to contribute as ${a(role)}.`
  const done = activities(jobs)
  const roles = [...new Set(titled.map(r => t(r.title)))].slice(0, 3)
  const level = t(data.careerLevel)
  const ranked = level && level !== 'Fresher' && !/senior|junior|lead|manager|director|head|trainee/i.test(headline)
    && ['Junior', 'Mid-Level', 'Senior'].includes(level) ? `${level} ` : ''

  return clean([
    [
      `${headline} with ${length ? `${length} of` : 'professional'} experience${inArea}${inWhere}.`,
      climbed ? `Progressed ${climbed}.` : '', history ? sentence(upper(history)) : '', holds,
      skills.length ? `Skilled in ${skillText}.` : '', goal,
    ],
    [
      `Professional with ${length ? `${length} of ` : ''}experience${inWhere}${roles.length ? `, including work as ${joinNatural(roles)}` : ''}.`,
      climbed ? `Career has progressed ${climbed}.` : '',
      skills.length ? `Key skills: ${skills.join(', ')}.` : '', holds,
      role ? `Now looking for the next step as ${a(role)}.` : '',
    ],
    [
      role && role !== headline ? `${headline} seeking a role as ${a(role)}.` : `${headline} looking to take on further responsibility.`,
      `Brings ${length ? `${length} of` : 'practical'} experience${inArea}${latest && t(latest.company) ? `, most recently${at(latest)}` : ''}.`,
      skills.length ? `Strengths include ${skillText}.` : '', holds,
    ],
    [
      `${ranked}${headline} with hands-on experience${inArea}${inWhere}.`,
      done ? `Day-to-day work has included ${done}.` : '',
      length ? `Total experience: ${length}.` : '', skills.length ? `Works with ${skillText}.` : '', goal,
    ],
    [
      done ? `Experienced in ${done}.` : `Experienced ${headline}${inWhere}.`,
      length ? `Has ${length} of experience as ${joinNatural(roles) || 'a professional'}.` : (roles.length ? `Has worked as ${joinNatural(roles)}.` : ''),
      skills.length ? `Familiar with ${skillText}.` : '', holds,
    ],
    [
      sentence(`${area ? `${upper(area)} professional` : 'Working professional'}${inWhere}${length ? ` with ${length} of experience` : ''}`),
      history ? sentence(upper(history)) : '', done ? `Responsibilities have included ${done}.` : '',
      role ? `Interested in ${a(role)} position where this experience is useful.` : '',
    ],
  ])
}

export const summaryOptions = (data: ResumeData, now = new Date()): string[] =>
  primaryKind(data) === 'summary' ? professionalOptions(data, now) : objectiveOptions(data, now)

export const generateObjective = (data: ResumeData, currentYear?: number): string =>
  summaryOptions(data, currentYear ? new Date(currentYear, new Date().getMonth(), 15) : new Date())[0] ?? ''

/** What prints: the candidate's own wording, else a draft for the section that leads their resume. */
export const objectiveText = (data: ResumeData) =>
  t(data.objective) || (primaryKind(data) === 'objective' ? objectiveOptions(data)[0] ?? '' : '')
export const professionalText = (data: ResumeData) =>
  t(data.summary) || (primaryKind(data) === 'summary' ? professionalOptions(data)[0] ?? '' : '')
