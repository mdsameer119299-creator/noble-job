/** Professional summary / career objective, built only from entered facts. The candidate reviews it before export. */
import { educationView, filledExperience, orderedEducation, splitList, summaryHeading } from './content'
import { durationWords, parseDate, totalExperience } from './duration'
import { latestFirst, roleFor } from './generate'
import type { ExperienceRecord, ResumeData } from './model'
import { classifyRole, roleByKey, seniorityOf } from './roles'

export { summaryHeading }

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

export function summaryOptions(data: ResumeData, now = new Date()): string[] {
  const role = t(data.targetRole)
  const jobs = latestFirst(filledExperience(data))
  const titled = jobs.filter(r => t(r.title))
  if (!role && !titled.length) return []
  const skills = splitList(data.skills).slice(0, 4)
  const skillText = joinNatural(skills)
  const edu = qualification(data, now.getFullYear())
  const industry = t(data.industry).replace(/\s+(industry|sector)\.?$/i, '')

  if (!jobs.length) {
    const field = roleByKey(classifyRole(role)).field
    const study = edu ? (edu.pursuing ? `Currently pursuing ${edu.text}.` : `Completed ${edu.text}.`) : ''
    const aim = industry ? ` in the ${industry} industry` : ''
    const skillsLine = skills.length ? `Skills include ${skillText}.` : ''
    const first = [`Seeking an entry-level opportunity as ${a(role)}${aim}.`, study, skillsLine]
    const second = [
      edu ? sentence(`${edu.text} ${edu.pursuing ? 'student' : edu.school ? 'pass candidate' : 'graduate'} looking to begin a career as ${a(role)}${aim}`)
        : sentence(`Looking to begin a career as ${a(role)}${aim}`),
      skills.length ? `Brings skills in ${skillText} and is ready to learn on the job.` : 'Ready to learn on the job.',
    ]
    const third = [
      sentence(`Career objective: to start as ${a(role)}${aim}${field ? ` and build practical experience in ${field}` : ''}`),
      study, skills.length ? `Keen to apply skills in ${skillText}.` : '',
    ]
    return [first, second, third].map(parts => parts.filter(Boolean).join(' '))
  }

  const total = totalExperience(data.experience, now)
  // A total that leaves jobs out would understate it, so none is stated.
  const length = total.unknown ? '' : durationWords(total.months, total.approximate)
  const latest = titled[0]
  const headline = latest ? t(latest.title) : 'Professional'
  const fields = [...new Set(titled.map(r => roleFor(r, data).field).filter(Boolean))]
  const area = fields.length ? joinNatural(fields.slice(0, 2)) : ''
  const inArea = area ? ` in ${area}` : ''
  const inIndustry = industry ? ` in the ${industry} industry` : ''
  const at = (r: ExperienceRecord) => (t(r.company) ? ` at ${bare(r.company)}` : '')
  const previous = titled[1]
  // The headline already names the latest title, so only the employer is added here.
  const earlier = previous && (previous.title !== latest?.title || previous.company !== latest?.company)
    ? `previously ${t(previous.title)}${at(previous)}` : ''
  const where = latest && t(latest.company) ? `${latest.current ? 'Currently' : 'Most recently'} with ${bare(latest.company)}` : ''
  const history = [where, earlier].filter(Boolean).join(', ')
  const climbed = progression(jobs)
  const holds = edu ? `${edu.pursuing ? 'Currently pursuing' : 'Holds'} ${edu.text}.` : ''
  const goal = !role ? ''
    : role === headline ? 'Looking to bring this experience to a new role.' : `Seeking to contribute as ${a(role)}.`

  const first = [
    `${headline} with ${length ? `${length} of` : 'professional'} experience${inArea}${inIndustry}.`,
    climbed ? `Progressed ${climbed}.` : '', history ? sentence(history[0].toUpperCase() + history.slice(1)) : '', holds,
    skills.length ? `Skilled in ${skillText}.` : '', goal,
  ]
  const roles = [...new Set(titled.map(r => t(r.title)))].slice(0, 3)
  const second = [
    `Professional with ${length ? `${length} of ` : ''}experience${inIndustry}${roles.length ? `, including work as ${joinNatural(roles)}` : ''}.`,
    climbed ? `Career has progressed ${climbed}.` : '',
    skills.length ? `Key skills: ${skills.join(', ')}.` : '', holds,
    role ? `Now looking for the next step as ${a(role)}.` : '',
  ]
  const third = [
    role && role !== headline ? `${headline} seeking a role as ${a(role)}.` : `${headline} looking to take on further responsibility.`,
    `Brings ${length ? `${length} of` : 'practical'} experience${inArea}${latest && t(latest.company) ? `, most recently${at(latest)}` : ''}.`,
    skills.length ? `Strengths include ${skillText}.` : '', holds,
  ]
  return [first, second, third].map(parts => parts.filter(Boolean).join(' '))
}

export const generateObjective = (data: ResumeData, currentYear?: number): string =>
  summaryOptions(data, currentYear ? new Date(currentYear, new Date().getMonth(), 15) : new Date())[0] ?? ''

export const summaryText = (data: ResumeData) => t(data.objective) || generateObjective(data)
