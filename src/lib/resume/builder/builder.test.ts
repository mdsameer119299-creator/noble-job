/** Resume builder logic tests.  npm run test:resume-builder */
import assert from 'node:assert/strict'
import { changeLevel, emptyEducation, emptyExperience, emptyResume, validateResume, type ResumeData, type EducationRecord } from './model'
import { correctText, professionalRewrite, suggestions } from './writing'
import { chunkText, educationDetails, educationView, orderedEducation, splitList, summaryHeading } from './content'
import { generateObjective } from './summary'
import { chooseLayout, paginate, SCALES, type Measurement } from './paginate'
import { THEMES, contrast, customTheme, resolveTheme, type Theme } from './themes'
import { TEMPLATES } from './templates'

let passed = 0
let failed = 0
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  PASS  ${name}`) }
  catch (err) { failed++; console.error(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}
const edu = (over: Partial<EducationRecord>): EducationRecord => ({ ...emptyEducation(), ...over })
const person = (over: Partial<ResumeData>): ResumeData => ({ ...emptyResume(), fullName: 'Asha Kumari', targetRole: 'Office Assistant', ...over })

test('10th and 12th need only level, board and year', () => {
  for (const level of ['secondary', 'senior'] as const) {
    assert.deepEqual(validateResume(person({ education: [edu({ level, board: 'CBSE', year: '2025' })] })), {})
    const r = edu({ level })
    const errors = validateResume(person({ education: [r] }))
    assert.deepEqual(Object.keys(errors).sort(), [`${r.id}.board`, `${r.id}.year`].sort())
  }
})
test('higher levels need only the qualification', () => {
  assert.deepEqual(validateResume(person({ education: [
    edu({ level: 'diploma', course: 'ITI Fitter' }), edu({ level: 'graduation', degree: 'B.A.' }),
    edu({ level: 'postgraduation', degree: 'MBA' }), edu({ level: 'doctorate', degree: 'Ph.D.' }),
  ] })), {})
})
test('untouched extra education rows do not raise errors', () => {
  assert.deepEqual(validateResume(person({ education: [edu({ level: 'graduation', degree: 'B.Sc.' }), emptyEducation()] })), {})
})
test('an empty form reports name, role and education level', () => {
  const errors = validateResume(emptyResume())
  assert.ok(errors.fullName && errors.targetRole && errors['edu-first.level'])
})
test('bad year and email are rejected; blank email is fine', () => {
  const r = edu({ level: 'graduation', degree: 'B.A.', year: '20' })
  const errors = validateResume(person({ email: 'abc', education: [r] }))
  assert.ok(errors.email && errors[`${r.id}.year`])
})
test('changing level clears old values but keeps year and score', () => {
  const from = edu({ level: 'senior', board: 'CBSE', stream: 'Science', schoolName: 'ABC', year: '2022', score: '80' })
  const to = changeLevel(from, 'graduation')
  assert.equal(to.board + to.stream + to.schoolName, '')
  assert.equal(to.year, '2022')
  assert.equal(to.score, '80')
  assert.equal(from.board, 'CBSE')
})
test('the example wording is suggested exactly', () => {
  assert.equal(professionalRewrite('3 years exp in computer'), 'Three years of experience in computer operations.')
})
test('corrections fix spelling without adding facts', () => {
  assert.equal(correctText('i handeled custmer complains'), 'I handled customer complaints')
  assert.equal(professionalRewrite('i was responsable for daily sales report'), 'Responsible for daily sales report.')
})
test('clean text yields no suggestion', () => {
  assert.deepEqual(suggestions('Managed customer enquiries and sales reporting.'), [])
  assert.deepEqual(suggestions(''), [])
})
test('education is ordered highest first and formatted', () => {
  const data = person({ education: [edu({ level: 'secondary', board: 'CBSE', year: '2018', score: '81' }), edu({ level: 'graduation', degree: 'B.Com', score: '7.4' })] })
  const [first, second] = orderedEducation(data).map(r => educationView(r, 2026))
  assert.equal(first.title, 'B.Com')
  assert.equal(first.meta, 'CGPA 7.4')
  assert.equal(second.title, 'Class X')
  assert.equal(second.meta, '2018  |  81%')
})
test('objective uses only entered facts and has no placeholders', () => {
  const bare = generateObjective(person({ education: [edu({ level: 'secondary', board: 'CBSE', year: '2025' })] }), 2026)
  assert.match(bare, /^To obtain a position as an Office Assistant where I can learn, develop professionally/)
  assert.ok(!/Class X|CBSE/.test(bare), bare)
  assert.equal(generateObjective(emptyResume()), '')
  for (const word of ['undefined', 'null', '[', 'motivated', 'hardworking']) assert.ok(!bare.toLowerCase().includes(word))
})
test('future passing year reads as pursuing', () => {
  const text = generateObjective(person({ education: [edu({ level: 'graduation', degree: 'B.A.', year: '2028' })] }), 2026)
  assert.match(text, /^Currently pursuing my B\.A\., I am/)
})
test('abbreviated degrees keep their full stop, and the college stays in Education', () => {
  const text = generateObjective(person({ education: [edu({ level: 'graduation', degree: 'B.A.', university: 'Patna University' })] }), 2026)
  assert.match(text, /^Having completed my B\.A\., I am/)
  assert.ok(!text.includes('Patna'), text)
})
test('heading depends on real experience', () => {
  assert.equal(summaryHeading(person({ experience: [emptyExperience()] })), 'Career Objective')
  assert.equal(summaryHeading(person({ experience: [{ ...emptyExperience(), title: 'Clerk' }] })), 'Professional Summary')
})
test('lists are de-duplicated', () => {
  assert.deepEqual(splitList('Excel, excel; Typing\n'), ['Excel', 'Typing'])
})
test('pagination keeps blocks whole and splits only oversized ones', () => {
  assert.deepEqual(paginate([{ key: 'a', height: 60 }, { key: 'b', height: 60 }], 100), [['a'], ['b']])
  assert.deepEqual(
    paginate([{ key: 'big', height: 150, parts: [{ key: 'p1', height: 75 }, { key: 'p2', height: 75 }] }], 100),
    [['p1'], ['p2']],
  )
})
test('a tall block skips a header-shortened first page instead of overflowing it', () => {
  assert.deepEqual(paginate([{ key: 'a', height: 90 }], 100, 70), [[], ['a']])
  assert.deepEqual(paginate([{ key: 'a', height: 40 }, { key: 'b', height: 90 }], 100, 70), [['a'], ['b']])
})

const readable = (t: Theme) => {
  assert.ok(contrast(t.accent, '#ffffff') >= 4.5, `${t.name} accent on white`)
  assert.ok(contrast(t.accent, t.tint) >= 4.5, `${t.name} accent on tint`)
  assert.ok(contrast('#ffffff', t.dark) >= 7, `${t.name} white on dark`)
  assert.ok(contrast(t.onDark, t.dark) >= 4.5, `${t.name} highlight on dark`)
}

test('every listed theme stays readable', () => {
  assert.equal(THEMES.length, 12)
  THEMES.forEach(readable)
})

test('any custom colour is adjusted until readable', () => {
  const picks = ['#ffffff', '#ffff00', '#000000', '#ff0000', '#00ff00', '#0000ff', '#f5f5dc', '#ffc0cb', '#808080']
  for (let i = 0; i < 0xffffff; i += 123457) picks.push(`#${i.toString(16).padStart(6, '0')}`)
  picks.forEach(hex => readable(customTheme(hex)))
})

test('each template has a default theme and reset returns to it', () => {
  assert.equal(TEMPLATES.length, 4)
  for (const t of TEMPLATES) assert.equal(resolveTheme(null, t.defaultTheme).id, t.defaultTheme)
  assert.equal(resolveTheme('teal', 'navy').id, 'teal')
  assert.equal(resolveTheme('#123456', 'navy').id, 'custom')
})

const column = (...heights: number[]) => heights.map((height, i) => ({ key: `k${i}`, height }))
const sized = (standard: number[], roomy: number[] = standard) => (scale: number, isRoomy: boolean, air: number): Measurement => ({
  main: column(...(isRoomy ? roomy : standard).map(h => h * scale * (1 + air * 0.3))), side: [], first: 1000, capacity: 1000,
})

test('short resumes use the roomy layout and spread sections', () => {
  const layout = chooseLayout(sized([100, 100, 100], [200, 200, 200]))
  assert.equal(layout.roomy, true)
  assert.equal(layout.scale, SCALES[0])
  assert.ok(layout.gapMain > 30 && layout.gapMain <= 100)
  assert.ok(layout.air > 0 && layout.air <= 1)
})

test('full resumes keep the standard layout on one page', () => {
  const layout = chooseLayout(sized([300, 300, 300]))
  assert.equal(layout.roomy, false)
  assert.equal(layout.main.length, 1)
})

test('long resumes print at normal size over several pages', () => {
  const layout = chooseLayout(sized([600, 600, 600]))
  assert.deepEqual([layout.scale, layout.gapMain, layout.main.length], [1, 0, 3])
})

test('very long text is split without losing any of it', () => {
  const text = 'Answered customer calls and recorded each query. '.repeat(40) + 'x'.repeat(1000)
  const chunks = chunkText(text)
  assert.ok(chunks.length > 3 && chunks.every(c => c.length <= 900))
  assert.equal(chunks.join('').replace(/\s/g, ''), text.replace(/\s/g, ''))
  assert.deepEqual(chunkText('Short line'), ['Short line'])
})

test('detailed education lines show only entered values', () => {
  const r = edu({ level: 'secondary', schoolName: 'City School', board: 'CBSE', year: '2025', score: '72' })
  assert.deepEqual(educationDetails(r, 2026), [['School', 'City School'], ['Board', 'CBSE'], ['Passing year', '2025'], ['Percentage', '72%']])
  assert.deepEqual(educationDetails(edu({ level: 'secondary', board: 'CBSE' }), 2026), [['Board', 'CBSE']])
})

console.log(`\nresume-builder tests: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exitCode = 1
