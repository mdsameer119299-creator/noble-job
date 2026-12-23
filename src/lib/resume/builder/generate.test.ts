/** Content-generation logic tests.  npm run test:resume-builder */
import assert from 'node:assert/strict'
import { emptyEducation, emptyExperience, emptyResume, type ExperienceRecord, type ResumeData } from './model'
import { classifyRole, seniorityOf } from './roles'
import { experienceDates } from './content'
import { durationWords, parseDuration, totalExperience } from './duration'
import {
  achievementPrompts, dutySuggestions, missingInfo, projectIdeas, repeatedLines, resumeOrder, skillSuggestions,
} from './generate'
import { generateObjective, summaryOptions } from './summary'
import { professionalRewrite } from './writing'
import { sanitizeResume } from './saved'
import { assistPayload, assistPrompt, parseAssistReply, readAssistRequest } from './assist'

let passed = 0
let failed = 0
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  PASS  ${name}`) }
  catch (err) { failed++; console.error(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}
const NOW = new Date(2026, 11, 15)
const job = (title: string, over: Partial<ExperienceRecord> = {}): ExperienceRecord => ({ ...emptyExperience(), title, company: 'ABC Technologies', ...over })
const person = (over: Partial<ResumeData>): ResumeData => ({ ...emptyResume(), fullName: 'Asha Kumari', targetRole: 'Computer Operator', ...over })
const bcom = { ...emptyEducation('e1'), level: 'graduation' as const, degree: 'B.Com', specialisation: 'Accounting', university: 'Patna University', year: '2022' }
const offered = (data: ResumeData) => Object.values(dutySuggestions(data))

test('job titles map to different professions', () => {
  const families = ['Computer Operator', 'Sales Executive', 'Accountant', 'Graphic Designer', 'Teacher', 'HR Executive', 'Software Developer', 'Civil Engineer', 'Engineering Manager']
    .map(classifyRole)
  assert.equal(new Set(families).size, families.length, families.join(','))
  assert.equal(classifyRole('Senior Software Developer'), classifyRole('Developer'))
})
test('seniority is read from the title', () => {
  assert.deepEqual(['Intern', 'Junior Developer', 'Developer', 'Senior Developer', 'Team Lead', 'Engineering Manager', 'Assistant Manager'].map(seniorityOf),
    ['trainee', 'junior', 'mid', 'senior', 'lead', 'manager', 'lead'])
})
test('computer operator duties are about computer work', () => {
  const [lines] = offered(person({ experience: [job('Computer Operator')] }))
  assert.ok(lines.length >= 6)
  assert.ok(lines.some(l => /record/i.test(l)) && lines.some(l => /data/i.test(l)) && lines.some(l => /report/i.test(l)))
})
test('a current job is worded in the present tense', () => {
  const [past] = offered(person({ experience: [job('Computer Operator')] }))
  const [now] = offered(person({ experience: [job('Computer Operator', { current: true })] }))
  assert.ok(past[0].startsWith('Maintained'), past[0])
  assert.ok(now[0].startsWith('Maintain '), now[0])
})
test('five jobs of the same kind never get the same suggestion twice', () => {
  const lists = offered(person({ experience: [1, 2, 3, 4, 5].map(() => job('Computer Operator')) }))
  const all = lists.flat()
  assert.equal(new Set(all).size, all.length)
  assert.ok(lists.every(l => l.length >= 3), lists.map(l => l.length).join(','))
})
test('developer, senior, team lead and engineering manager all differ', () => {
  const lists = offered(person({ targetRole: 'Engineering Manager', experience: ['Developer', 'Senior Developer', 'Team Lead', 'Engineering Manager'].map(t => job(t)) }))
  const all = lists.flat()
  assert.equal(new Set(all).size, all.length)
  assert.ok(lists.every(l => l.length >= 4))
  assert.ok(lists[3].some(l => /hiring|budget|roadmap|performance review/i.test(l)))
  assert.ok(lists[2].some(l => /code|sprint|release/i.test(l)), 'a team lead among developers gets software duties')
})
test('the core duties go to the core role, not the senior one', () => {
  const data = person({ targetRole: 'Developer', experience: [job('Developer'), job('Senior Developer')] })
  const lists = dutySuggestions(data)
  assert.ok(lists[data.experience[0].id].includes('Developed application features from agreed requirements'))
  assert.ok(lists[data.experience[1].id].includes('Designed the technical approach for larger features'))
})
test('the summary does not repeat the job title three times', () => {
  const [text] = summaryOptions(person({ experience: [job('Computer Operator', { duration: '3 years' })] }), NOW)
  assert.ok(text.match(/Computer Operator/g)!.length <= 2, text)
})
test('jobs print latest first only when every job is dated', () => {
  const old = job('A', { start: 'Jan 2016', end: 'Dec 2018' })
  const recent = job('B', { start: 'Jan 2019', current: true })
  assert.deepEqual(resumeOrder([old, recent]).map(r => r.title), ['B', 'A'])
  assert.deepEqual(resumeOrder([old, job('C')]).map(r => r.title), ['A', 'C'])
})
test('a confirmed duty stays listed for its own job and leaves the others', () => {
  const data = person({ experience: [job('Computer Operator'), job('Computer Operator')] })
  const first = offered(data)
  data.experience[0].responsibilities = first[0][0]
  const after = dutySuggestions(data)
  assert.ok(after[data.experience[0].id].includes(first[0][0]))
  assert.ok(!after[data.experience[1].id].includes(first[0][0]))
})
test('no suggestion states a number, percentage or award', () => {
  const titles = ['Sales Manager', 'Accountant', 'Teacher', 'Driver', 'Nurse', 'HR Executive', 'Receptionist', 'Security Guard', 'Chef', 'Electrician']
  const all = offered(person({ experience: titles.map(t => job(t)) })).flat()
  assert.ok(all.length > 30)
  for (const line of all) assert.ok(!/\d|%|award|ranked|exceeded/i.test(line), line)
})
test('a job without a title gets no suggestions', () => {
  assert.deepEqual(offered(person({ experience: [job('')] })), [[]])
})
test('repeated lines across jobs are reported', () => {
  const data = person({ experience: [job('Clerk', { responsibilities: 'Maintained records.\nAnswered calls' }), job('Clerk', { responsibilities: 'maintained records' })] })
  assert.deepEqual(repeatedLines(data), ['maintained records'])
})

test('durations are read from typed text', () => {
  assert.equal(parseDuration('3 years'), 36)
  assert.equal(parseDuration('2 yrs 6 months'), 30)
  assert.equal(parseDuration('18 months'), 18)
  assert.equal(parseDuration('3'), 36)
  assert.equal(parseDuration('a while'), null)
})
test('overlapping jobs are not counted twice', () => {
  const total = totalExperience([job('A', { start: 'Jan 2020', end: 'Dec 2021' }), job('B', { start: 'Jan 2021', end: 'Dec 2022' })], NOW)
  assert.equal(total.months, 36)
  assert.equal(total.approximate, false)
})
test('a current job counts to today; numeric month formats work', () => {
  assert.equal(totalExperience([job('A', { start: '01/2026', current: true })], NOW).months, 12)
  assert.equal(totalExperience([job('A', { start: '2024-03', end: '2024-08' })], NOW).months, 6)
})
test('year-only dates are approximate and missing dates are not guessed', () => {
  assert.deepEqual(totalExperience([job('A', { start: '2019', end: '2022' })], NOW), { months: 36, approximate: true, unknown: 0 })
  assert.deepEqual(totalExperience([job('A')], NOW), { months: 0, approximate: false, unknown: 1 })
  assert.equal(totalExperience([job('A', { start: 'Jan 2024' })], NOW).unknown, 1)
  assert.equal(totalExperience([job('A', { duration: '3 years' })], NOW).months, 36)
})
test('duration words', () => {
  assert.equal(durationWords(36, false), 'three years')
  assert.equal(durationWords(42, false), 'over three years')
  assert.equal(durationWords(36, true), 'around three years')
  assert.equal(durationWords(6, false), 'six months')
  assert.equal(durationWords(12, false), 'one year')
  assert.equal(durationWords(12, true), '')
  assert.equal(durationWords(0, false), '')
})
test('a typed duration shows on the resume when there are no dates', () => {
  assert.equal(experienceDates(job('A', { duration: '3 years' })), '3 years')
  assert.equal(experienceDates(job('A', { start: 'Jan 2020', end: 'Jan 2022', duration: '2 years' })), 'Jan 2020 – Jan 2022')
})

test('experienced summary uses duration, role, employer, degree and target', () => {
  const data = person({ targetRole: 'Office Administrator', education: [bcom], skills: 'MS Excel, Tally',
    experience: [job('Computer Operator', { start: 'Jan 2023', end: 'Dec 2025' })] })
  const [text] = summaryOptions(data, NOW)
  for (const part of ['Computer Operator', 'three years', 'computer operations', 'ABC Technologies', 'B.Com in Accounting', 'MS Excel and Tally', 'Office Administrator']) {
    assert.ok(text.includes(part), `${part} missing from: ${text}`)
  }
  assert.ok(!/entry-level|fresher/i.test(text))
})
test('unknown duration is never invented', () => {
  const [text] = summaryOptions(person({ experience: [job('Computer Operator')] }), NOW)
  assert.ok(!/\byears?\b|\bmonths?\b/i.test(text), text)
})
test('fresher objective uses degree, specialisation and role', () => {
  const options = summaryOptions(person({ targetRole: 'Accounts Assistant', education: [bcom] }), NOW)
  assert.ok(options.length >= 2 && new Set(options).size === options.length)
  for (const text of options) {
    assert.ok(text.includes('Accounts Assistant'), text)
    assert.ok(!/experience of|years of experience|hardworking|undefined/i.test(text), text)
  }
  assert.ok(options[0].includes('B.Com in Accounting'), options[0])
})
test('industry is mentioned only when typed', () => {
  const base = person({ experience: [job('Sales Executive')] })
  assert.ok(!/industry/i.test(summaryOptions(base, NOW)[0]))
  assert.match(summaryOptions({ ...base, industry: 'retail' }, NOW)[0], /retail industry/i)
})
test('career progression is described in date order', () => {
  const data = person({ targetRole: 'Engineering Manager', experience: [
    job('Developer', { start: 'Jan 2016', end: 'Dec 2018' }), job('Team Lead', { start: 'Jan 2019', current: true })] })
  assert.match(summaryOptions(data, NOW)[0], /from Developer to Team Lead/)
})
test('objective is empty without a target role', () => {
  assert.equal(generateObjective(emptyResume()), '')
})

test('skill suggestions follow role and qualification and skip listed ones', () => {
  const data = person({ targetRole: 'Accountant', education: [bcom], skills: 'tally' })
  const skills = skillSuggestions(data)
  assert.ok(skills.includes('GST') && skills.includes('MS Excel'))
  assert.ok(!skills.some(s => s.toLowerCase() === 'tally'))
  assert.notDeepEqual(skills, skillSuggestions(person({ targetRole: 'Graphic Designer' })))
})
test('project ideas and achievement prompts invent nothing', () => {
  assert.ok(projectIdeas(person({ targetRole: 'Software Developer' })).length >= 2)
  for (const q of achievementPrompts('Sales Executive')) assert.ok(q.endsWith('?'), q)
})
test('missing information is listed', () => {
  const data = person({ experience: [job('Clerk', { company: '' })] })
  const notes = missingInfo(data).join(' | ')
  for (const part of ['company name', 'dates', 'duties', 'skills', 'phone or email']) assert.ok(notes.includes(part), `${part}: ${notes}`)
})
test('rough notes are reworded without new facts', () => {
  assert.equal(professionalRewrite('making daily report and doing data entry work'), 'Prepared daily report and doing data entry work.')
  assert.equal(professionalRewrite('handling customer complains'), 'Handled customer complaints')
})
test('saving keeps the new fields', () => {
  const data = person({ industry: 'retail', experience: [job('A', { duration: '2 years' })] })
  const clean = sanitizeResume(data)!
  assert.equal(clean.industry, 'retail')
  assert.equal(clean.experience[0].duration, '2 years')
})

test('the AI request leaves out name, contacts, employer and institution', () => {
  const data = person({ email: 'asha@example.com', phone: '+91 98765 43210', location: 'Patna', education: [bcom], skills: 'Tally',
    experience: [job('Computer Operator', { responsibilities: 'call 9876543210 or mail asha@example.com for data entry' })] })
  const text = JSON.stringify(assistPayload(data))
  for (const secret of ['Asha', 'asha@example.com', '9876543210', '98765', 'Patna', 'ABC Technologies']) assert.ok(!text.includes(secret), `${secret} in ${text}`)
  assert.ok(text.includes('Computer Operator') && text.includes('data entry') && text.includes('B.Com'))
})
test('the server accepts only the expected shape and caps it', () => {
  assert.equal(readAssistRequest(null), null)
  assert.equal(readAssistRequest({ targetRole: '', jobs: [] }), null)
  const clean = readAssistRequest({ targetRole: 'x'.repeat(500), jobs: Array(20).fill({ id: 'a', title: 'Clerk', notes: 'n'.repeat(5000), company: 'secret' }), extra: 1 })!
  assert.ok(clean.targetRole.length <= 120 && clean.jobs.length <= 6 && clean.jobs[0].notes.length <= 600)
  assert.ok(!JSON.stringify(clean).includes('secret'))
  assert.match(assistPrompt(clean), /JSON/)
})
test('AI output with invented figures, awards or repeats is dropped', () => {
  const request = readAssistRequest({ targetRole: 'Clerk', jobs: [{ id: 'a', title: 'Clerk' }, { id: 'b', title: 'Clerk' }] })!
  const reply = 'Here you go:\n```json\n' + JSON.stringify({
    jobs: [
      { id: 'a', duties: ['Maintained office files', 'Increased output by 40%', 'Handled 200 records daily', 'Received the best employee award', 7] },
      { id: 'b', duties: ['Maintained office files', 'Answered phone calls'] },
      { id: 'zz', duties: ['Not asked for'] },
    ],
    summaries: ['Clerk seeking a new role.', 'Clerk with 12 years of experience.'],
  }) + '\n```'
  assert.deepEqual(parseAssistReply(reply, request), {
    duties: { a: ['Maintained office files'], b: ['Answered phone calls'] },
    summaries: ['Clerk seeking a new role.'],
  })
  assert.equal(parseAssistReply('sorry, I cannot', request), null)
})

console.log(`\nresume-content tests: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exitCode = 1
