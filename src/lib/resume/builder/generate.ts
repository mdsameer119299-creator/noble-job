/**
 * Drafts suggestions from what the candidate entered. Pure and local: no network, no AI.
 * Suggestions are never part of the resume until the candidate ticks or adds them.
 */
import { filledExperience, splitLines, splitList } from './content'
import { skillNames } from './entries'
import { titlesOfFamily } from './jobTitles'
import { parseDate, parseDuration } from './duration'
import type { ExperienceRecord, ResumeData } from './model'
import { extrasFor } from './roleExtras'
import { GENERAL, ROLES, classifyRole, roleByKey, seniorityOf, type RoleProfile, type Seniority } from './roles'
import { SOFT_SKILLS } from './options'

const CHOSEN: Record<string, Seniority> = {
  'Trainee / Intern': 'trainee', Junior: 'junior', 'Mid-Level': 'mid', Senior: 'senior',
  'Team Lead / Supervisor': 'lead', Manager: 'manager', Director: 'manager',
}
/** The seniority the candidate picked for a job, else what its title suggests. */
export const levelOf = (record: ExperienceRecord): Seniority => CHOSEN[record.seniority] ?? seniorityOf(record.title)

const PRESENT: Record<string, string> = {
  Added: 'Add', Allocated: 'Allocate', Answered: 'Answer', Applied: 'Apply', Arranged: 'Arrange', Assigned: 'Assign', Assisted: 'Assist',
  Automated: 'Automate', Billed: 'Bill', Broke: 'Break', Built: 'Build', Carried: 'Carry', Checked: 'Check', Cleaned: 'Clean',
  Coached: 'Coach', Collected: 'Collect', Communicated: 'Communicate', Completed: 'Complete', Conducted: 'Conduct', Controlled: 'Control',
  Coordinated: 'Coordinate', Created: 'Create', Delivered: 'Deliver', Demonstrated: 'Demonstrate', Designed: 'Design', Developed: 'Develop',
  Diagnosed: 'Diagnose', Documented: 'Document', Edited: 'Edit', Entered: 'Enter', Escalated: 'Escalate', Estimated: 'Estimate',
  Explained: 'Explain', Fixed: 'Fix', Followed: 'Follow', Forecast: 'Forecast', Gathered: 'Gather', Gave: 'Give', Guided: 'Guide',
  Handled: 'Handle', Held: 'Hold', Helped: 'Help', Improved: 'Improve', Informed: 'Inform', Inspected: 'Inspect', Installed: 'Install',
  Investigated: 'Investigate', Joined: 'Join', Kept: 'Keep', Labelled: 'Label', Led: 'Lead', Maintained: 'Maintain', Managed: 'Manage',
  Mentored: 'Mentor', Monitored: 'Monitor', Operated: 'Operate', Optimised: 'Optimise', Organised: 'Organise', Oversaw: 'Oversee',
  Patrolled: 'Patrol', Performed: 'Perform', Planned: 'Plan', Posted: 'Post', Prepared: 'Prepare', Presented: 'Present',
  Proofread: 'Proofread', Provided: 'Provide', Published: 'Publish', Raised: 'Raise', Read: 'Read', Received: 'Receive',
  Reconciled: 'Reconcile', Recorded: 'Record', Recruited: 'Recruit', Refactored: 'Refactor', Repaired: 'Repair', Reported: 'Report',
  Researched: 'Research', Resolved: 'Resolve', Responded: 'Respond', Reviewed: 'Review', Revised: 'Revise', Scanned: 'Scan',
  Scheduled: 'Schedule', Secured: 'Secure', Sent: 'Send', Set: 'Set', Shared: 'Share', Supervised: 'Supervise', Supported: 'Support',
  Tallied: 'Tally', Taught: 'Teach', Tested: 'Test', Took: 'Take', Tracked: 'Track', Trained: 'Train', Turned: 'Turn', Typed: 'Type',
  Unblocked: 'Unblock', Understood: 'Understand', Updated: 'Update', Used: 'Use', Verified: 'Verify', Visited: 'Visit',
  Watched: 'Watch', Welcomed: 'Welcome', Worked: 'Work', Wrote: 'Write',
}

/** Present tense for the first verb, and for a second verb joined by "and". */
export function toPresent(line: string): string {
  return line
    .replace(/^[A-Z][a-z]+/, v => PRESENT[v] ?? v)
    .replace(/ and ([a-z]+ed|gave|took|kept|wrote|led|set)\b/g, (whole, v: string) => {
      const base = PRESENT[v[0].toUpperCase() + v.slice(1)]
      return base ? ` and ${base.toLowerCase()}` : whole
    })
}

export const normaliseLine = (line: string) => line.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim()

const COMMON: Record<'trainee' | 'junior' | 'senior' | 'lead' | 'manager', (work: string) => string[]> = {
  trainee: w => [`Completed induction and on-the-job training in ${w}`, `Assisted senior colleagues with day-to-day ${w} tasks`, 'Followed documented procedures and asked for guidance when needed'],
  junior: w => [`Supported the team with routine ${w} tasks`, 'Escalated difficult cases to senior colleagues'],
  senior: w => [`Handled more complex ${w} cases`, `Guided newer colleagues in ${w}`, `Checked colleagues’ ${w} work for accuracy`, `Suggested improvements to ${w} processes`],
  lead: w => [`Allocated daily ${w} tasks across the team`, 'Reviewed team output and gave feedback', 'Trained new team members on procedures', 'Resolved issues escalated by team members', `Reported the team’s ${w} progress to management`],
  manager: w => [`Planned ${w} objectives and tracked progress against them`, 'Led hiring, onboarding and performance reviews for the team', `Managed budgets and resources for ${w}`, 'Defined processes and quality standards', 'Reported performance and risks to senior management', 'Developed team members through coaching'],
}

/** Every line that could be offered for a job of this profile and level. */
function pool(role: RoleProfile, level: Seniority): string[] {
  const work = role.field || 'team'
  const ladder = (step: 'senior' | 'lead' | 'manager') => role.ladder?.[step] ?? COMMON[step](work)
  switch (level) {
    case 'trainee': return [...COMMON.trainee(work), ...role.duties.slice(0, 5)]
    case 'junior': return [...role.duties, ...COMMON.junior(work)]
    case 'senior': return [...ladder('senior'), ...role.duties]
    case 'lead': return ladder('lead')
    case 'manager': return ladder('manager')
    default: return role.duties
  }
}

/** A bare "Team Lead" or "Manager" takes the profession of the candidate's other work. */
export function roleFor(record: ExperienceRecord, data: ResumeData): RoleProfile {
  const own = classifyRole(record.title)
  const vague = own === GENERAL.key || own === 'engineering'
  if (!vague) return roleByKey(own)
  const others = [...data.experience.map(r => r.title), data.targetRole].map(classifyRole)
    .filter(k => k !== GENERAL.key && k !== 'engineering')
  const isLeadership = ['lead', 'manager'].includes(levelOf(record))
  return roleByKey(isLeadership && others.length ? others[0] : own)
}

/** Current job first, then by latest end date; undated jobs keep their order. */
export function latestFirst(records: ExperienceRecord[]): ExperienceRecord[] {
  const when = (r: ExperienceRecord) => (r.current ? Infinity : parseDate(r.end)?.index ?? parseDate(r.start)?.index ?? -Infinity)
  return [...records].sort((a, b) => (when(a) === when(b) ? 0 : when(b) > when(a) ? 1 : -1))
}

/** The order jobs print in: latest first when all are dated, otherwise as entered. */
export function resumeOrder(records: ExperienceRecord[]): ExperienceRecord[] {
  return records.every(r => r.current || parseDate(r.end) || parseDate(r.start)) ? latestFirst(records) : records
}

const PER_JOB = 8

/**
 * Suggested duties per job id. No line is offered to two jobs: jobs that share a profile and level split the
 * pool between them. A line already typed into another job is withdrawn too.
 */
export function dutySuggestions(data: ResumeData): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  const groups = new Map<string, ExperienceRecord[]>()
  for (const record of latestFirst(data.experience)) {
    out[record.id] = []
    if (!record.title.trim()) continue
    const key = `${roleFor(record, data).key}:${levelOf(record)}`
    groups.set(key, [...(groups.get(key) ?? []), record])
  }

  const typed = new Map(data.experience.map(r => [r.id, new Set(splitLines(r.responsibilities).map(normaliseLine))]))
  const taken = new Set<string>()
  // Leaders choose first, then the core role, so each level keeps the lines most typical of it.
  const rank: Seniority[] = ['manager', 'lead', 'mid', 'senior', 'junior', 'trainee']
  const ordered = [...groups].sort((a, b) => rank.indexOf(a[0].split(':')[1] as Seniority) - rank.indexOf(b[0].split(':')[1] as Seniority))

  for (const [, records] of ordered) {
    const lines = pool(roleFor(records[0], data), levelOf(records[0])).filter(l => !taken.has(normaliseLine(l)))
    const share = Math.min(PER_JOB, Math.floor(lines.length / records.length))
    records.forEach((record, i) => {
      const own = lines.slice(i * share, (i + 1) * share)
      own.forEach(l => taken.add(normaliseLine(l)))
      const usedElsewhere = (line: string) => [...typed].some(([id, set]) =>
        id !== record.id && (set.has(normaliseLine(line)) || set.has(normaliseLine(toPresent(line)))))
      out[record.id] = own.filter(l => !usedElsewhere(l)).map(l => (record.current ? toPresent(l) : l))
    })
  }
  return out
}

/** Lines the candidate has typed into more than one job. */
export function repeatedLines(data: ResumeData): string[] {
  const seen = new Map<string, Set<string>>()
  for (const r of data.experience) {
    for (const line of [...splitLines(r.responsibilities), ...splitLines(r.achievements)]) {
      const key = normaliseLine(line)
      if (key) seen.set(key, (seen.get(key) ?? new Set()).add(r.id))
    }
  }
  return [...seen].filter(([, ids]) => ids.size > 1).map(([line]) => line)
}

const EDUCATION_SKILLS: [RegExp, string[]][] = [
  [/b\.?\s?com|m\.?\s?com|commerce|account|chartered/i, ['Tally', 'MS Excel', 'GST', 'Bookkeeping']],
  [/computer|\bbca\b|\bmca\b|information technology|\bit\b|software/i, ['Programming fundamentals', 'Databases', 'MS Office', 'Internet and email']],
  [/\bbba\b|\bmba\b|management|business/i, ['Business communication', 'MS Excel', 'Presentation skills']],
  [/mechanical/i, ['AutoCAD', 'Manufacturing processes']],
  [/civil/i, ['AutoCAD', 'Quantity estimation']],
  [/electric|electronic/i, ['Circuit fundamentals', 'Electrical safety']],
  [/education|\bb\.?\s?ed\b/i, ['Lesson Planning', 'Classroom Management']],
  [/english|journalism|mass comm/i, ['Written communication', 'Research']],
]

function educationText(data: ResumeData): string {
  return data.education.map(e => [e.degree, e.course, e.specialisation, e.stream].join(' ')).join(' ')
}

export function skillSuggestions(data: ResumeData, limit = 12): string[] {
  const titles = [data.targetRole, ...filledExperience(data).map(r => r.title)].filter(t => t.trim())
  const fromRoles = titles.map(t => roleByKey(classifyRole(t)).skills)
  const fromEducation = EDUCATION_SKILLS.filter(([p]) => p.test(educationText(data))).map(([, s]) => s)
  const lists = [...fromRoles.slice(0, 1), ...fromEducation, ...fromRoles.slice(1)]
  if (!lists.length) lists.push(GENERAL.skills)
  const have = new Set(skillNames(data.skills).map(s => s.toLowerCase()))
  const out: string[] = []
  // Take from each source in turn so the qualification is not crowded out by the role.
  for (let i = 0; i < 12 && out.length < limit; i++) {
    for (const list of lists) {
      const skill = list[i]
      if (skill && out.length < limit && !have.has(skill.toLowerCase())) {
        have.add(skill.toLowerCase())
        out.push(skill)
      }
    }
  }
  return out
}

export function projectIdeas(data: ResumeData): string[] {
  const key = classifyRole(data.targetRole)
  const role = key !== GENERAL.key ? roleByKey(key) : roleByKey(classifyRole(educationText(data)))
  const have = new Set(data.projects.map(p => p.name.trim().toLowerCase()))
  return role.projects.filter(p => !have.has(p.toLowerCase()))
}

/** The profession that drives suggestions: the target role, else past jobs, else the qualification. */
export function mainFamily(data: ResumeData): string {
  const titles = [data.targetRole, ...latestFirst(filledExperience(data)).map(r => r.title), educationText(data)]
  return titles.map(classifyRole).find(k => k !== GENERAL.key) ?? GENERAL.key
}

const unlisted = (options: string[], current: string) => {
  const have = new Set(splitList(current).map(s => s.toLowerCase()))
  return options.filter(o => !have.has(o.toLowerCase()))
}
export const certificationSuggestions = (data: ResumeData) => unlisted(extrasFor(mainFamily(data)).certifications, data.certifications)
export const interestSuggestions = (data: ResumeData) => unlisted(extrasFor(mainFamily(data)).interests, data.interests)
export const achievementStarters = (data: ResumeData) => unlisted(extrasFor(mainFamily(data)).achievements, data.achievements)

const EDUCATION_FAMILIES: [RegExp, string[]][] = [
  [/b\.?\s?com|m\.?\s?com|commerce|account|chartered/i, ['accounts', 'banking']],
  [/computer|\bbca\b|\bmca\b|information technology|software/i, ['software', 'itSupport']],
  [/\bbba\b|\bmba\b|pgdm/i, ['marketing', 'hr', 'sales']],
  [/mechanical|automobile|fitter|welder|turner|machinist/i, ['mechanical']],
  [/civil|draughtsman/i, ['civil']],
  [/electric|electronic|wireman/i, ['electrical']],
  [/\bb\.?\s?ed\b|d\.?el\.?ed|education|ctet/i, ['teaching']],
  [/nursing|\banm\b|\bgnm\b/i, ['health']],
  [/pharm|lab/i, ['lab']],
  [/\bll\.?[bm]\b|company secretary/i, ['legal']],
  [/journalism|mass comm/i, ['content']],
  [/hotel|hospitality|culinary/i, ['hospitality']],
  [/design|fine arts/i, ['design']],
  [/social work|\bmsw\b/i, ['publicservice']],
]

/** Titles that fit what the candidate has already entered. Empty until there is something to go on. */
export function suggestTitles(data: ResumeData, limit = 6): string[] {
  const soft = new Set(SOFT_SKILLS.map(s => s.toLowerCase()))
  const skills = skillNames(data.skills).map(s => s.toLowerCase()).filter(s => !soft.has(s))
  const fromJobs = latestFirst(filledExperience(data)).map(r => classifyRole(r.title)).filter(k => k !== GENERAL.key)
  const fromSkills = ROLES
    .map(role => ({ key: role.key, hits: role.skills.filter(s => skills.includes(s.toLowerCase())).length }))
    .filter(r => r.hits >= 2)
    .sort((a, b) => b.hits - a.hits)
    .map(r => r.key)
  const study = educationText(data)
  const fromEducation = EDUCATION_FAMILIES.filter(([p]) => p.test(study)).flatMap(([, f]) => f)
  const families = [...new Set([...fromJobs, ...fromSkills.slice(0, 2), ...fromEducation])].slice(0, 3)

  const skip = new Set([data.targetRole, ...data.otherRoles].map(s => s.trim().toLowerCase()))
  const lists = families.map(f => titlesOfFamily(f).filter(t => !skip.has(t.toLowerCase())))
  const out: string[] = []
  for (let i = 0; i < limit && out.length < limit; i++) {
    for (const list of lists) if (list[i] && out.length < limit && !out.includes(list[i])) out.push(list[i])
  }
  return out
}

/** Questions only. Achievements are never written for the candidate. */
export function achievementPrompts(title: string): string[] {
  const byRole: Record<string, string> = {
    sales: 'Did you meet or beat a sales target, and by how much?',
    computer: 'Roughly how many records or documents did you handle in a day?',
    support: 'How many customers did you usually help in a day?',
    teaching: 'Which classes did you teach, and did results improve?',
    software: 'What did you build or speed up, and who used it?',
    accounts: 'Did you close books or clear a backlog faster than before?',
  }
  return [
    byRole[classifyRole(title)] ?? 'What got better because of your work?',
    'Did you receive a named award or written appreciation?',
  ]
}

export function missingInfo(data: ResumeData): string[] {
  const out: string[] = []
  filledExperience(data).forEach((r, i) => {
    const name = r.title.trim() || `Job ${i + 1}`
    const gaps = [
      !r.title.trim() && 'job title',
      !r.company.trim() && 'company name',
      !(parseDate(r.start) && (r.current || parseDate(r.end))) && !parseDuration(r.duration) && 'dates (month and year) or duration',
      !splitLines(r.responsibilities).length && 'duties you performed',
    ].filter(Boolean)
    if (gaps.length) out.push(`${name}: add ${gaps.join(', ')}.`)
  })
  if (filledExperience(data).some(r => [r.start, r.end].some(v => /^\s*\d{4}\s*$/.test(v)))) {
    out.push('Add months to your job dates so total experience can be stated exactly.')
  }
  if (data.education.some(e => (e.level === 'graduation' || e.level === 'postgraduation') && !e.specialisation.trim())) {
    out.push('Add your specialisation or major subject.')
  }
  if (!splitList(data.skills).length) out.push('Add your skills.')
  if (!data.phone.trim() && !data.email.trim()) out.push('Add a phone or email so employers can reach you.')
  return out
}
