/** npm run test:resume-analytics */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BuilderEvent, deviceFromUserAgent, indiaDay, isBot, parseBuilderEvent, placeFromHeaders } from './schema'
import { classifySource } from './client'
import { breakdownCsv, conversionRate, csvCell, parseRange, trendCsv, type Report } from './report'
import { CONSENT_QUESTION, candidateType, highestEducation, parseDesign, sanitizeResume } from '../builder/saved'
import { isSameOrigin } from '../../utils/requestGuards'

let passed = 0
let failed = 0
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  PASS  ${name}`) }
  catch (err) { failed++; console.error(`  FAIL  ${name}\n        ${(err as Error).message.split('\n')[0]}`) }
}

const PHONE = 'Mozilla/5.0 (Linux; Android 14; SM-A146B) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36'
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36'
const headers = (h: Record<string, string> = {}) => ({ get: (k: string) => h[k] ?? null })
const context = { userAgent: PHONE, headers: headers({ 'x-vercel-ip-country': 'IN', 'x-vercel-ip-country-region': 'DL', 'x-vercel-ip-city': 'Delhi' }), environment: 'production', now: new Date('2026-12-23T20:00:00Z') }
const cid = '11111111-2222-4333-8444-555555555555'
const base = { sid: 'aaaaaaaa-bbbb', cid, template: 'modern', colour: 'teal', education: 'graduation', candidate: 'fresher' }
const parse = (body: object) => parseBuilderEvent(body, context)

test('only the listed event names are accepted', () => {
  assert.equal(parse({ ...base, event: 'resume_builder_anything' }), null)
  for (const event of Object.values(BuilderEvent)) assert.ok(parse({ ...base, event }), event)
})

test('typed personal details are dropped, whatever field they arrive in', () => {
  const row = parse({ ...base, event: BuilderEvent.PDF_DOWNLOADED, name: 'Asha Kumari', email: 'asha@example.com', phone: '9876543210',
    template: 'Asha Kumari', colour: '#asha', education: 'Asha School', candidate: 'asha', sourceHost: 'asha@example.com', props: { x: 'Asha' } })
  assert.ok(row)
  assert.doesNotMatch(JSON.stringify(row), /asha|9876543210/i)
  assert.equal(row!.template, null)
})

test('session and resume ids must look like ids', () => {
  assert.equal(parse({ ...base, event: BuilderEvent.STARTED, sid: 'asha@example.com' }), null)
  assert.equal(parse({ ...base, event: BuilderEvent.STARTED, cid: 'not-a-uuid' }), null)
  assert.ok(parse({ sid: base.sid, event: BuilderEvent.VISIT }))
})

test('repeat downloads and completions share a key; a different design is a new export', () => {
  const dl = (extra = {}) => parse({ ...base, event: BuilderEvent.PDF_DOWNLOADED, ...extra })!.dedupe_key
  assert.equal(dl(), dl())
  assert.notEqual(dl(), dl({ template: 'executive' }))
  assert.equal(parse({ ...base, event: BuilderEvent.COMPLETED })!.dedupe_key, parse({ ...base, event: BuilderEvent.COMPLETED, template: 'executive' })!.dedupe_key)
})

test('a visitor is counted once per India day', () => {
  assert.equal(indiaDay(new Date('2026-12-23T20:00:00Z')), '2026-12-24')
  assert.match(parse({ sid: base.sid, event: BuilderEvent.VISIT })!.dedupe_key, /:2026-12-24$/)
})

test('place and source are kept on visits only; the city is never kept', () => {
  const visit = parse({ ...base, event: BuilderEvent.VISIT, source: 'search', sourceHost: 'www.google.com' })!
  assert.deepEqual([visit.country, visit.region, visit.source, visit.source_host], ['IN', 'DL', 'search', 'www.google.com'])
  assert.doesNotMatch(JSON.stringify(visit), /Delhi/)
  const started = parse({ ...base, event: BuilderEvent.STARTED, source: 'search' })!
  assert.deepEqual([started.country, started.source], [null, null])
  assert.deepEqual(placeFromHeaders(headers({ 'x-vercel-ip-country': '<x>' })), { country: null, region: null })
})

test('experience events set fresher or experienced', () => {
  assert.equal(parse({ ...base, event: BuilderEvent.EXPERIENCE_ADDED })!.candidate_type, 'experienced')
  assert.equal(parse({ ...base, event: BuilderEvent.EXPERIENCE_SKIPPED })!.candidate_type, 'fresher')
})

test('device categories and crawler filtering', () => {
  assert.equal(deviceFromUserAgent(PHONE), 'mobile')
  assert.equal(deviceFromUserAgent(DESKTOP), 'desktop')
  assert.equal(deviceFromUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), 'tablet')
  for (const ua of ['', 'Googlebot/2.1', 'HeadlessChrome/120', 'curl/8.0']) assert.ok(isBot(ua), ua)
  assert.equal(isBot(DESKTOP), false)
  assert.equal(parseBuilderEvent({ ...base, event: BuilderEvent.VISIT }, { ...context, userAgent: 'Googlebot/2.1' }), null)
})

test('traffic source is a category and a host, never an address', () => {
  const at = (ref: string, search = '') => classifySource(ref, search, 'www.noblejob.in')
  assert.deepEqual(at(''), { source: 'direct', sourceHost: '' })
  assert.deepEqual(at('https://www.google.co.in/search?q=asha'), { source: 'search', sourceHost: 'www.google.co.in' })
  assert.equal(at('https://l.facebook.com/x').source, 'social')
  assert.equal(at('https://t.co/abc').source, 'social')
  assert.equal(at('https://microsoft.com/').source, 'referral')
  assert.equal(at('https://www.noblejob.in/jobs/private').source, 'internal')
  assert.deepEqual(at('', '?utm_source=WhatsApp Group'), { source: 'campaign', sourceHost: 'whatsappgroup' })
})

test('cross-site requests are recognised', () => {
  assert.ok(isSameOrigin({ headers: headers({ origin: 'https://www.noblejob.in', host: 'www.noblejob.in' }) }))
  assert.equal(isSameOrigin({ headers: headers({ origin: 'https://evil.example', host: 'www.noblejob.in' }) }), false)
})

test('saved resumes keep only known fields and never a photo', () => {
  const out = sanitizeResume({ fullName: 'A', photo: 'data:image/png', isAdmin: true, skills: 'x'.repeat(9000),
    education: [{ id: 'x', level: 'graduation', degree: 'B.Com', extra: 1 }, { level: 'wizard' }],
    experience: [{ title: 'Clerk', current: 'yes' }] })!
  assert.doesNotMatch(JSON.stringify(out), /photo|isAdmin|extra|wizard/)
  assert.equal(out.skills.length, 3000)
  assert.equal(out.experience[0].current, false)
  assert.equal(highestEducation(out), 'graduation')
  assert.equal(candidateType(out), 'experienced')
  assert.equal(sanitizeResume('nope'), null)
})

test('design input is checked', () => {
  assert.deepEqual(parseDesign({ template: 'modern', colour: '#AABBCC' }), { template: 'modern', colour: '#aabbcc' })
  assert.equal(parseDesign({ template: 'x' }), null)
  assert.equal(parseDesign({ template: 'modern', colour: 'red; drop' }), null)
})

test('the consent question is the agreed wording and nothing is saved without consent', () => {
  assert.equal(CONSENT_QUESTION, 'Would you like to securely save a copy of your resume with Noble Job so you can access and update it later?')
  const route = readFileSync('src/app/api/resume/saved/route.ts', 'utf8')
  assert.match(route, /resume\.body\.consent !== true/)
  const card = readFileSync('src/components/resume/builder/SaveResumeCard.tsx', 'utf8')
  assert.match(card, /useState\(false\)/)
  assert.match(card, /disabled=\{!consent \|\| busy\}/)
})

test('the service role never appears in browser code', () => {
  for (const file of ['src/lib/resume/analytics/client.ts', 'src/lib/analytics/events.ts', 'src/components/resume/builder/SaveResumeCard.tsx',
    'src/components/candidate/SavedResumes.tsx', 'src/components/admin/resume-analytics/ResumeAnalytics.tsx', 'src/components/admin/resume-analytics/SavedResumeViewer.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /SERVICE_ROLE|supabaseAdmin|supabase\/admin/, file)
  }
})

test('every admin analytics route checks for an administrator first', () => {
  for (const file of ['route.ts', 'saved/route.ts', 'saved/[id]/route.ts']) {
    const source = readFileSync(`src/app/api/admin/resume-analytics/${file}`, 'utf8')
    assert.match(source, /const auth = await requireAdminApi\(\)\n {2}if \(auth\.error\) return auth\.error/, file)
  }
})

const report: Report = {
  totals: { visitors: 8, started: 5, education: 4, previewed: 4, completed: 2, downloads: 3, convertedVisitors: 2, saveAccepted: 1,
    saveDeclined: 1, experienceAdded: 1, experienceSkipped: 3, photoAdded: 1, photoSkipped: 1 },
  trend: [{ bucket: '2026-12-10', visitors: 8, started: 5, completed: 2, downloads: 3 }],
  templates: [{ key: 'modern', downloaded: 2, selected: 2 }], colours: [], education: [], candidateTypes: [], devices: [], sources: [],
  referrers: [{ key: '=cmd|calc', count: 1 }], places: [{ country: 'IN', region: 'DL', visitors: 6 }], savedResumes: 1,
}

test('conversion is completed visitors over all visitors', () => {
  assert.equal(conversionRate(report.totals), 25)
  assert.equal(conversionRate({ ...report.totals, visitors: 0 }), 0)
})

test('CSV export matches the report and cannot run spreadsheet formulas', () => {
  assert.equal(trendCsv(report), 'period_start,unique_visitors,resumes_started,resumes_completed,pdf_downloads\r\n2026-12-10,8,5,2,3\r\n')
  const csv = breakdownCsv(report, { from: '2026-12-01', to: '2026-12-10' })
  assert.match(csv, /totals,conversion_rate,percent,25\r\n/)
  assert.match(csv, /template,modern,downloaded,2\r\n/)
  assert.match(csv, /place,IN-DL,visitors,6\r\n/)
  assert.match(csv, /referrer,'=cmd\|calc,count,1/)
  assert.equal(csvCell('a,"b"'), '"a,""b"""')
})

test('date ranges are validated', () => {
  const q = (s: string) => parseRange(new URLSearchParams(s), new Date('2026-12-23T20:00:00Z'))
  assert.deepEqual(q(''), { from: '2026-11-25', to: '2026-12-24', bucket: 'day' })
  assert.equal(q('from=2026-12-02&to=2026-12-01'), null)
  assert.equal(q('from=2026-02-31&to=2026-03-02'), null)
  assert.equal(q('from=2020-01-01&to=2026-01-01'), null)
  assert.equal(q('bucket=year'), null)
})

console.log(`\nresume-analytics: ${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
