/** Resume builder logic tests.  npm run test:resume-builder */
import assert from 'node:assert/strict'
import { changeLevel, emptyEducation, emptyExperience, emptyResume, validateResume, type ResumeData, type EducationRecord } from './model'
import { correctText, professionalRewrite, suggestions } from './writing'
import { educationView, generateObjective, orderedEducation, splitList, summaryHeading } from './content'
import { paginate } from './paginate'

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
  assert.equal(bare, 'Seeking an opportunity as an Office Assistant. Educational qualification: Class X (CBSE).')
  assert.equal(generateObjective(emptyResume()), '')
  for (const word of ['undefined', 'null', '[', 'motivated', 'hardworking']) assert.ok(!bare.toLowerCase().includes(word))
})
test('future passing year reads as pursuing', () => {
  const text = generateObjective(person({ education: [edu({ level: 'graduation', degree: 'B.A.', year: '2028' })] }), 2026)
  assert.match(text, /Currently pursuing B\.A\./)
})
test('abbreviated degrees keep their full stop before the institution', () => {
  const text = generateObjective(person({ education: [edu({ level: 'graduation', degree: 'B.A.', university: 'Patna University' })] }), 2026)
  assert.match(text, /B\.A\. \(Patna University\)\./)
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

console.log(`\nresume-builder tests: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exitCode = 1
