/** Guided builder logic: job titles, role suggestions, new fields.  npm run test:resume-builder */
import assert from 'node:assert/strict'
import { JOB_CATEGORIES, ALL_TITLES, familyOfTitle } from './jobTitles'
import { GENERAL, ROLES, classifyRole, roleByKey, seniorityOf } from './roles'
import { extrasFor } from './roleExtras'
import { formatEntry, parseEntries, skillNames } from './entries'
import {
  EDUCATION_LEVELS, emptyDetail, emptyEducation, emptyEntry, emptyExperience, emptyResume, validateResume,
  type ResumeData,
} from './model'
import { dutySuggestions, interestSuggestions, skillSuggestions, certificationSuggestions, suggestTitles } from './generate'
import { objectiveGroups, objectiveOptions, objectiveText, professionalGroups, professionalOptions, professionalText, primaryKind } from './summary'
import { ROLE_AIMS, inSentence } from './phrases'
import { assistPayload } from './assist'
import { groupSkills, headerPreferences, personalDetails, orderedEducation, experienceMeta } from './content'
import { resumeGuide } from './guide'
import { analyticsLevel, sanitizeResume } from './saved'
import { clearDraft, hasContent, loadDraft, saveDraft, type DraftStorage } from './draft'

let passed = 0
let failed = 0
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  PASS  ${name}`) }
  catch (err) { failed++; console.error(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}
const NOW = new Date(2026, 11, 15)
const person = (over: Partial<ResumeData>): ResumeData => ({ ...emptyResume(), fullName: 'Asha Kumari', ...over })
const job = (title: string, over = {}) => ({ ...emptyExperience(), title, company: 'ABC Technologies', ...over })
const edu = (over: object) => ({ ...emptyEducation(), ...over })
const has = (list: string[], ...items: string[]) => items.forEach(i => assert.ok(list.includes(i), `${i} not in ${list.join(', ')}`))

test('the database has every requested category, without duplicate titles', () => {
  const names = JOB_CATEGORIES.map(c => c.name)
  assert.equal(names.length, 22)
  has(names, 'Administration & Office Management', 'Banking & Insurance', 'Data Science & Analytics', 'Legal & Compliance', 'Other Professional Roles')
  for (const c of JOB_CATEGORIES) {
    assert.ok(c.titles.length >= 10, `${c.name} has only ${c.titles.length}`)
    assert.equal(new Set(c.titles).size, c.titles.length, c.name)
  }
  assert.ok(ALL_TITLES.length >= 450, String(ALL_TITLES.length))
  has(ALL_TITLES, 'Marketing Executive', 'Digital Marketing Manager', 'SEO Executive', 'HR Executive', 'Accountant', 'Financial Analyst',
    'Business Development Executive', 'Software Developer', 'Web Developer', 'Data Analyst', 'Graphic Designer', 'Customer Support Executive',
    'Office Assistant', 'Administrative Officer', 'Teacher', 'Civil Engineer', 'Production Manager', 'Operations Manager', 'Project Manager')
})
test('every listed title has role-specific suggestions', () => {
  const generic = ALL_TITLES.filter(t => roleByKey(classifyRole(t)).key === GENERAL.key)
  assert.deepEqual(generic, [])
})
test('listed titles use their own profession, not a look-alike word', () => {
  assert.equal(classifyRole('Medical Representative'), 'sales')
  assert.equal(classifyRole('Digital Marketing Executive'), 'digital')
  assert.equal(classifyRole('Accountant'), 'accounts')
  assert.equal(classifyRole('Software Developer'), 'software')
  assert.equal(classifyRole('Teacher'), 'teaching')
  assert.equal(familyOfTitle('  software developer '), 'software')
})
test('custom titles still work', () => {
  assert.equal(classifyRole('Zumba Choreography Lead Xyz'), GENERAL.key)
  assert.equal(classifyRole('Junior Tally Accountant (Retail)'), 'accounts')
})
test('skills follow the selected role', () => {
  const of = (targetRole: string) => skillSuggestions(person({ targetRole }), 20)
  has(of('Digital Marketing Executive'), 'SEO', 'SEM', 'Social Media Marketing', 'Google Ads', 'Meta Ads', 'Content Marketing')
  has(of('Accountant'), 'GST', 'Tally', 'Financial Reporting', 'Bookkeeping', 'MS Excel')
  has(of('Software Developer'), 'JavaScript', 'Python', 'React', 'SQL', 'Git')
  assert.ok(of('Teacher').includes('Lesson Planning'))
  assert.ok(!of('Teacher').includes('JavaScript'))
})
test('a skill already listed with a level is not suggested again', () => {
  const data = person({ targetRole: 'Accountant', skills: 'Tally (Advanced)' })
  assert.ok(!skillSuggestions(data, 20).includes('Tally'))
})
test('certifications and interests follow the role and are only suggestions', () => {
  const cert = (targetRole: string) => certificationSuggestions(person({ targetRole })).join('|')
  assert.match(cert('Digital Marketing Executive'), /Google Ads.*Google Analytics|Google Analytics.*Google Ads/)
  assert.match(cert('Accountant'), /Tally/)
  assert.match(cert('Cloud Engineer'), /AWS/)
  const data = person({ targetRole: 'Teacher' })
  assert.ok(interestSuggestions(data).length >= 3)
  assert.equal(data.certifications + data.interests, '')
})
test('achievement starters leave the facts blank for the candidate', () => {
  for (const family of ['sales', 'accounts', 'software', 'teaching', 'digital', 'support']) {
    const list = extrasFor(family).achievements
    assert.ok(list.length >= 3, family)
    for (const line of list) { assert.ok(line.includes('___'), line); assert.ok(!/\d/.test(line), line) }
  }
})
test('an unfilled blank blocks the resume', () => {
  const data = person({ targetRole: 'Accountant', education: [edu({ level: 'graduation', degree: 'B.Com' })], achievements: 'Cleared ___ pending entries' })
  assert.ok(validateResume(data).achievements)
  assert.deepEqual(validateResume({ ...data, achievements: 'Cleared the pending entries' }), {})
})
test('selected seniority overrides the title', () => {
  const data = person({ targetRole: 'Developer', experience: [job('Developer', { seniority: 'Manager' })] })
  assert.ok(Object.values(dutySuggestions(data))[0].some(l => /hiring|roadmap|budget|performance review/i.test(l)))
})

test('name and level entries round-trip', () => {
  assert.equal(formatEntry({ name: 'Hindi', level: 'Native' }), 'Hindi (Native)')
  assert.equal(formatEntry({ name: 'Excel', level: '' }), 'Excel')
  assert.deepEqual(parseEntries('Hindi (Native), English, C (programming)'), [
    { name: 'Hindi', level: 'Native' }, { name: 'English', level: '' }, { name: 'C (programming)', level: '' },
  ])
  assert.deepEqual(skillNames('MS Excel (Advanced), Tally'), ['MS Excel', 'Tally'])
})
test('skills split into technical and soft only when asked', () => {
  assert.deepEqual(groupSkills('Tally (Advanced), Communication, Teamwork'), [
    ['Technical Skills', ['Tally (Advanced)']], ['Soft Skills', ['Communication', 'Teamwork']],
  ])
})

test('education levels include all requested choices', () => {
  has(EDUCATION_LEVELS.map(l => l.label), '10th / Secondary', '12th / Higher Secondary', 'Diploma', 'ITI', 'Undergraduate', 'Graduate',
    'Postgraduate', 'Master’s Degree', 'PhD / Doctorate', 'Professional Certification', 'Other')
})
test('new education levels validate and print highest first', () => {
  const data = person({ targetRole: 'Electrician', education: [
    edu({ level: 'certification', course: 'Wireman Licence' }), edu({ level: 'iti', course: 'ITI Electrician' }),
    edu({ level: 'secondary', board: 'CBSE', year: '2018' }), edu({ level: 'masters', degree: 'M.A.' }),
  ] })
  assert.deepEqual(validateResume(data), {})
  assert.deepEqual(orderedEducation(data).map(r => r.level), ['masters', 'iti', 'secondary', 'certification'])
})
test('statistics keep the levels the database accepts', () => {
  const allowed = [null, 'secondary', 'senior', 'diploma', 'graduation', 'postgraduation', 'doctorate']
  for (const { value } of EDUCATION_LEVELS) assert.ok(allowed.includes(analyticsLevel(value)), value)
})
test('each section is validated', () => {
  const r = job('Clerk', { start: 'Jan 2024', end: 'Jan 2020' })
  const data = person({ targetRole: 'Clerk', profile: 'experienced', phone: '12ab', education: [edu({ level: 'graduation', degree: 'B.A.' })], experience: [r] })
  const errors = validateResume(data)
  assert.ok(errors.phone && errors[`${r.id}.end`])
  assert.ok(validateResume({ ...data, experience: [] }).experience)
  assert.deepEqual(validateResume({ ...data, profile: 'fresher', experience: [], phone: '+91 98765-43210' }), {})
})

test('a fresher gets a career objective and three or more wordings', () => {
  const data = person({ targetRole: 'Digital Marketing Executive', profile: 'fresher', skills: 'SEO, Content Marketing',
    education: [edu({ level: 'graduation', degree: 'BBA' })] })
  assert.equal(primaryKind(data), 'objective')
  const options = objectiveOptions(data, NOW)
  assert.ok(options.length >= 6 && new Set(options).size === options.length, String(options.length))
  for (const text of options) {
    assert.ok(text.includes('Digital Marketing Executive'), text)
    assert.ok(!/Google Ads|Meta Ads|SEM\b|years? of experience|undefined/i.test(text), text)
  }
  assert.equal(objectiveText(data), options[0])
  assert.equal(professionalText(data), '')
})
test('an experienced candidate gets a professional summary from their own facts', () => {
  const data = person({ targetRole: 'Senior Accountant', profile: 'experienced', skills: 'Tally (Advanced), GST',
    experience: [job('Accountant', { start: 'Jan 2020', end: 'Dec 2025', industry: 'Manufacturing',
      responsibilities: 'Reconciled bank statements with the books\nVerified bills before payment' })] })
  assert.equal(primaryKind(data), 'summary')
  const options = professionalOptions(data, NOW)
  assert.ok(options.length >= 6 && new Set(options).size === options.length)
  const all = options.join(' ')
  for (const part of ['six years', 'Tally', 'GST', 'reconciling bank statements with the books', 'manufacturing']) {
    assert.ok(all.toLowerCase().includes(part.toLowerCase()), `${part}: ${all}`)
  }
  assert.ok(!/\(Advanced\)|Power BI|SAP|increased|award/i.test(all), all)
  assert.equal(objectiveText(data), '')
  assert.equal(objectiveText({ ...data, objective: 'My own words.' }), 'My own words.')
})

/** Reads like a person wrote it: no joined-up form fields, no claims the candidate did not make. */
function readsWell(text: string) {
  assert.ok(/^[A-Z]/.test(text) && text.endsWith('.'), text)
  assert.ok(!/undefined|\s{2}|\.\.| [,.]|\band and\b|, and,|\(|:|_/.test(text), text)
  assert.ok(!/Completed |Project work|Skills include|Key skills|Total experience|Works with |Career has/.test(text), text)
  assert.ok(!/hard ?working|highly motivated|proven|excellent|expert|results.driven|dynamic|passionate/i.test(text), text)
  assert.ok(!/\ba [AEIO][a-z]|\ba (HR|SEO|MIS|MBA|M\.)|\ban (B\.|U[IX])/.test(text), text)
}
const schoolLeaver = () => person({ targetRole: 'Admin Executive', profile: 'fresher', industry: 'Accounting & Audit',
  skills: 'MS Office, Communication, Email handling, Time management',
  education: [edu({ level: 'senior', schoolName: 'Green Valley School', board: 'CBSE', year: '2020', score: '78' })],
  projects: [{ id: 'p', name: 'Office filing tracker', details: '' }] })

test('a career objective is written as proper sentences, not a list of form entries', () => {
  const options = objectiveOptions(schoolLeaver(), NOW)
  assert.ok(options.length >= 12, String(options.length))
  assert.equal(new Set(options).size, options.length)
  for (const text of options) {
    readsWell(text)
    // School and projects have their own sections; the objective is about the job.
    assert.ok(!/Class XII|Green Valley|filing tracker/.test(text), text)
    const words = text.split(' ').length
    assert.ok(words >= 10 && words <= 65, `${words}: ${text}`)
  }
  assert.ok(options[0].includes('MS Office and email handling'), options[0])
  assert.ok(options[0].includes('communication and time management'), options[0])
  assert.ok(options.some(o => /your organisation/.test(o)))
  // The skills are not recited in the same words every time.
  const listed = options.filter(o => /my skills in/i.test(o)).length
  assert.ok(listed <= options.length / 2, `${listed} of ${options.length} say "my skills in"`)
  assert.ok(options.every(o => !o.includes('as well as my strengths')))
})
test('industries read naturally inside a sentence', () => {
  const text = (industry: string) => objectiveOptions(person({ targetRole: 'Clerk', profile: 'fresher', industry }), NOW).join(' ')
  assert.ok(text('Accounting & Audit').includes('in the accounting and audit industry'))
  assert.ok(text('FMCG').includes('in the FMCG industry'))
  assert.ok(text('BPO & Call Centre').includes('in the BPO and call centre industry'))
  assert.ok(text('Government & Public Sector').includes('in the government and public sector.') || text('Government & Public Sector').includes('in the government and public sector '))
  assert.ok(text('Tata Motors dealership').includes('Tata Motors dealership'))
})
test('wordings come in styles, and the short ones are short', () => {
  for (const groups of [objectiveGroups(schoolLeaver(), NOW), professionalGroups(person({ targetRole: 'Clerk', experience: [job('Clerk')] }), NOW)]) {
    assert.deepEqual(groups.map(g => g.label), ['Professional', 'Simple English', 'Short'])
    for (const g of groups) assert.ok(g.options.length >= 3, `${g.label} ${g.options.length}`)
    for (const text of groups[2].options) assert.ok(text.split(' ').length <= 36, text)
  }
})
test('the objective says what the chosen job is for', () => {
  const family = (title: string) => objectiveOptions(person({ targetRole: title, profile: 'fresher' }), NOW).join(' ')
  assert.ok(family('Accountant').includes(ROLE_AIMS.accounts))
  assert.ok(family('School Teacher').includes(ROLE_AIMS.teaching))
  assert.ok(!family('School Teacher').includes(ROLE_AIMS.accounts))
  for (const r of ROLES) assert.ok(ROLE_AIMS[r.key], `no aim for ${r.key}`)
})
test('a degree or an internship is woven in; nothing is claimed without one', () => {
  const none = objectiveOptions(person({ targetRole: 'Accountant', profile: 'fresher' }), NOW).join(' ')
  assert.ok(!/Having|pursuing|skills in|strengths in/.test(none), none)
  const degree = person({ targetRole: 'Accountant', profile: 'fresher', education: [edu({ level: 'graduation', degree: 'B.Com', year: '2020' })] })
  assert.ok(objectiveOptions(degree, NOW).some(o => o.startsWith('Having completed my B.Com, I ')))
  const studying = person({ ...degree, education: [edu({ level: 'graduation', degree: 'B.Com', year: '2099' })] })
  assert.ok(objectiveOptions(studying, NOW).some(o => o.startsWith('Currently pursuing my B.Com, I ')))
  const intern = person({ ...degree, internships: [{ ...emptyEntry(), title: 'Accounts Intern', organisation: 'Sample Traders' }] })
  assert.ok(objectiveOptions(intern, NOW)[0].startsWith('Having worked as an Accounts Intern at Sample Traders, I '), objectiveOptions(intern, NOW)[0])
})
test('skills read naturally inside a sentence', () => {
  assert.equal(inSentence('Email Handling'), 'email handling')
  assert.equal(inSentence('Time management'), 'time management')
  assert.equal(inSentence('Attention to Detail'), 'attention to detail')
  for (const name of ['MS Excel', 'Tally', 'GST', 'Google Analytics', 'Adobe Photoshop', 'Power BI', 'KYC Documentation', 'Node.js', 'C++']) {
    assert.ok(inSentence(name).startsWith(name.split(' ')[0]), inSentence(name))
  }
})
test('every wording reads well for every kind of job, fresher or experienced', () => {
  const titles = ['HR Executive', 'SEO Executive', 'UI Designer', 'MIS Executive', ...JOB_CATEGORIES.flatMap(c => c.titles.slice(0, 3))]
  for (const title of titles) {
    const skills = roleByKey(classifyRole(title)).skills.slice(0, 5).join(', ')
    for (const over of [{}, { skills }, { skills, industry: 'Retail', education: [edu({ level: 'masters', degree: 'M.Com', year: '2019' })] }]) {
      objectiveOptions(person({ targetRole: title, profile: 'fresher', ...over }), NOW).forEach(readsWell)
      const worked = person({ targetRole: title, profile: 'experienced', ...over, experience: [
        job('Office Assistant', { start: 'Jan 2020', end: 'Dec 2022' }),
        job(title, { start: 'Jan 2023', current: true, responsibilities: 'Prepared daily reports\nHandled customer calls' })] })
      objectiveOptions(worked, NOW).forEach(readsWell)
      professionalOptions(worked, NOW).forEach(readsWell)
    }
  }
})

test('every job choice shows on the resume unless the candidate hides it', () => {
  const data = person({ otherRoles: ['Tutor'], industry: 'Banking', careerLevel: 'Junior', employmentPreference: 'Full-Time', workPreference: 'Remote' })
  assert.equal(headerPreferences(data),
    'Also open to: Tutor  |  Industry: Banking  |  Career level: Junior  |  Full-Time  |  Remote')
  assert.equal(headerPreferences({ ...data, showPreferences: false }), '')
})
test('older drafts without the setting show the choices', () => {
  assert.equal(sanitizeResume({ fullName: 'A' })!.showPreferences, true)
  assert.equal(sanitizeResume({ showPreferences: false })!.showPreferences, false)
})
test('job details show the company industry and level, without repeating the title', () => {
  const meta = experienceMeta(job('Accountant', { industry: 'Retail', seniority: 'Junior', start: 'Jan 2024', end: 'Mar 2024' }))
  assert.equal(meta, 'ABC Technologies  |  Industry: Retail  |  Level: Junior  |  Jan 2024 – Mar 2024')
  assert.ok(!experienceMeta(job('Senior Accountant', { seniority: 'Senior' })).includes('Level:'))
})
test('the live preview says where each missing part comes from', () => {
  const blank = resumeGuide(person({ fullName: '', targetRole: '', profile: '', education: [], skills: '', experience: [], email: '', phone: '', location: '' }))
  assert.equal(blank.name, 'Your Name')
  assert.equal(blank.role, 'The job you want')
  assert.ok(blank.contact && blank.lead && blank.experience && blank.education && blank.skills)
  assert.equal(blank.practice, undefined)
})
test('a fresher is never shown an empty work experience section', () => {
  const fresher = resumeGuide(person({ profile: 'fresher', experience: [] }))
  assert.equal(fresher.experience, undefined)
  assert.ok(fresher.practice)
  assert.ok(!JSON.stringify(fresher).toLowerCase().includes('work experience'))
  assert.equal(resumeGuide(person({ profile: 'experienced', experience: [] })).experience![0], 'Work Experience')
})
test('guide lines disappear once the real content is there', () => {
  const full = resumeGuide(person({ fullName: 'A', targetRole: 'Accountant', profile: 'experienced', skills: 'Tally', phone: '9876543210',
    summary: 'S', experience: [job('Accountant')], education: [edu({ level: 'graduation', degree: 'B.Com' })] }))
  assert.deepEqual(Object.values(full).filter(Boolean), [])
})
test('job details show the chosen type and department', () => {
  assert.equal(experienceMeta(job('A', { employmentType: 'Internship', department: 'Finance', start: 'Jan 2024', end: 'Mar 2024' })),
    'ABC Technologies  |  Finance  |  Internship  |  Jan 2024 – Mar 2024')
})
test('saving keeps every new field and drops unknown ones', () => {
  const data = person({ profile: 'experienced', careerLevel: 'Senior', employmentPreference: 'Contract', workPreference: 'Hybrid',
    otherRoles: ['Tutor'], showPreferences: true, summary: 'S', achievements: 'A', memberships: 'M', publications: 'P', references: 'R',
    groupSkills: true, experience: [job('A', { industry: 'IT', employmentType: 'Full-Time', department: 'IT', seniority: 'Senior' })],
    internships: [{ ...emptyEntry(), title: 'Intern', organisation: 'X', period: '2 months', details: 'd' }],
    training: [{ ...emptyEntry(), title: 'T' }], volunteering: [{ ...emptyEntry(), title: 'V' }] })
  const clean = sanitizeResume({ ...data, photo: 'data:x' })!
  const strip = (d: ResumeData) => JSON.stringify(d, (k, v) => (k === 'id' ? undefined : v))
  assert.equal(strip(clean), strip(data))
  assert.equal(sanitizeResume({ profile: 'admin', otherRoles: Array(20).fill('x') })!.profile, '')
  assert.ok(sanitizeResume({ otherRoles: Array(20).fill('x') })!.otherRoles.length <= 5)
})
test('titles are suggested from education, skills and past jobs', () => {
  const fromEducation = suggestTitles(person({ education: [edu({ level: 'graduation', degree: 'B.Com' })] }))
  assert.ok(fromEducation.some(t => /account/i.test(t)), fromEducation.join())
  const fromSkills = suggestTitles(person({ skills: 'React, JavaScript' }))
  assert.ok(fromSkills.some(t => /developer/i.test(t)), fromSkills.join())
  const fromJobs = suggestTitles(person({ experience: [job('Teacher')] }))
  assert.ok(fromJobs.some(t => /teacher|tutor/i.test(t)), fromJobs.join())
  assert.deepEqual(suggestTitles(person({})), [])
})

const memory = (): DraftStorage & { size: () => number } => {
  const m = new Map<string, string>()
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v) }, removeItem: k => { m.delete(k) }, size: () => m.size }
}
test('progress is restored with its step, and never a photo', () => {
  const store = memory()
  const data = person({ targetRole: 'Teacher', profile: 'fresher' })
  saveDraft(store, { ...data, photo: 'data:x' } as ResumeData, 3)
  const back = loadDraft(store)!
  assert.equal(back.step, 3)
  assert.equal(back.data.targetRole, 'Teacher')
  assert.ok(!('photo' in back.data))
  clearDraft(store)
  assert.equal(loadDraft(store), null)
})
test('an empty form is not stored and a damaged draft is ignored', () => {
  const store = memory()
  assert.equal(hasContent(emptyResume()), false)
  saveDraft(store, emptyResume(), 0)
  assert.equal(store.size(), 0)
  store.setItem('nj-resume-draft-v1', '{bad')
  assert.equal(loadDraft(store), null)
})
test('a blocked browser store does not break the builder', () => {
  const blocked: DraftStorage = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') }, removeItem: () => { throw new Error('no') } }
  saveDraft(blocked, person({}), 1)
  clearDraft(blocked)
  assert.equal(loadDraft(blocked), null)
})


// Address and other personal details: all optional, printed only when filled.
test('no personal details are printed unless the candidate fills them in', () => {
  assert.deepEqual(personalDetails(person({ location: 'Lucknow', profile: 'fresher' })), [])
  assert.deepEqual(personalDetails(person({ gender: '  ', otherDetails: [{ ...emptyDetail(), label: 'Category' }] })), [])
})
test('personal details are labelled, ordered and only the filled ones appear', () => {
  const data = person({ fatherName: ' Ramesh Kumar ', motherName: 'Sunita Devi', dateOfBirth: '1998-08-05', gender: 'Female',
    maritalStatus: 'Single', nationality: 'Indian', drivingLicence: 'Two-wheeler', passport: 'Valid',
    otherDetails: [{ ...emptyDetail(), label: 'Willing to relocate', value: 'Yes' }, { ...emptyDetail(), value: 'no label' }] })
  assert.deepEqual(personalDetails(data), [
    ['Father’s Name', 'Ramesh Kumar'], ['Mother’s Name', 'Sunita Devi'], ['Date of Birth', '5 August 1998'], ['Gender', 'Female'],
    ['Marital Status', 'Single'], ['Nationality', 'Indian'], ['Driving Licence', 'Two-wheeler'], ['Passport', 'Valid'],
    ['Willing to relocate', 'Yes'],
  ])
  assert.deepEqual(personalDetails(person({ gender: 'Male' })), [['Gender', 'Male']])
})
test('the address is written as one line with city, state and PIN code', () => {
  const data = person({ address: '12, Station Road\nAliganj,', location: 'Lucknow', state: 'Uttar Pradesh', pincode: '226024' })
  assert.deepEqual(personalDetails(data), [['Address', '12, Station Road, Aliganj, Lucknow, Uttar Pradesh - 226024']])
  // A city or state already typed in the address is not repeated.
  assert.deepEqual(personalDetails(person({ address: 'Aliganj, Lucknow', location: 'Lucknow' })), [['Address', 'Aliganj, Lucknow']])
  assert.deepEqual(personalDetails(person({ address: 'A', permanentAddress: 'Village Rampur,\nSitapur' })),
    [['Current Address', 'A'], ['Permanent Address', 'Village Rampur, Sitapur']])
  assert.deepEqual(personalDetails(person({ permanentAddress: 'B' })), [['Permanent Address', 'B']])
})
test('a wrong date of birth or postal code is reported; blanks are fine', () => {
  const errors = (over: Partial<ResumeData>) => validateResume(person(over), 2026)
  assert.ok(!errors({}).dateOfBirth && !errors({}).pincode)
  assert.ok(errors({ dateOfBirth: '2031-01-01' }).dateOfBirth)
  assert.ok(errors({ dateOfBirth: '1899-01-01' }).dateOfBirth)
  assert.ok(!errors({ dateOfBirth: '1998-08-05' }).dateOfBirth)
  assert.ok(errors({ pincode: '22@' }).pincode)
  assert.ok(!errors({ pincode: '226 024' }).pincode)
})
test('saving keeps personal details, within limits', () => {
  const data = person({ address: 'x', state: 'Bihar', pincode: '800001', permanentAddress: 'y', fatherName: 'F', motherName: 'M',
    dateOfBirth: '2000-01-02', gender: 'Male', maritalStatus: 'Married', nationality: 'Indian', drivingLicence: 'LMV', passport: 'No',
    otherDetails: [{ ...emptyDetail(), label: 'L', value: 'V' }] })
  const clean = sanitizeResume(data)!
  assert.deepEqual(personalDetails(clean), personalDetails(data))
  assert.equal(sanitizeResume({ otherDetails: Array(50).fill({ label: 'a', value: 'b' }) })!.otherDetails.length, 8)
  assert.deepEqual(sanitizeResume({})!.otherDetails, [])
})
test('personal details are never sent for AI drafting', () => {
  const sent = JSON.stringify(assistPayload(person({ targetRole: 'Clerk', address: 'SecretStreet', fatherName: 'SecretFather',
    dateOfBirth: '1998-08-05', gender: 'SecretGender', otherDetails: [{ ...emptyDetail(), label: 'SecretLabel', value: 'SecretValue' }] })))
  assert.ok(!/Secret|1998/.test(sent), sent)
})

console.log(`\nguided-builder tests: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exitCode = 1
