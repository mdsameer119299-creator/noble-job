import { NextRequest } from 'next/server'
import { CONSENT_VERSION } from '@/lib/resume/builder/saved'
import { isMissingTable, readResume, reply, session, writer } from './_shared'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** GET: can this visitor save, and what have they saved? Signed-out callers get no data. */
export async function GET() {
  const { sb, user, eligible } = await session()
  if (!sb) return reply({ available: false, signedIn: false, eligible: false, resumes: [] })
  // The explicit user filter matters: administrators can read every row under RLS.
  const query = sb.from('saved_resumes').select('id, title, template, updated_at').order('updated_at', { ascending: false })
  const { data, error } = await (user ? query.eq('user_id', user.id) : query.limit(1))
  if (isMissingTable(error)) return reply({ available: false, signedIn: !!user, eligible: false, resumes: [] })
  return reply({ available: true, signedIn: !!user, eligible, resumes: user && !error ? data ?? [] : [] })
}

/** POST: save a copy. Requires an active candidate account and explicit consent. */
export async function POST(req: NextRequest) {
  const w = await writer(req)
  if ('error' in w) return w.error
  if (!w.eligible) return reply({ error: 'Saving is available to verified job-seeker accounts.' }, 403)
  const resume = await readResume(req)
  if (!resume) return reply({ error: 'Check the resume details and try again.' }, 400)
  if (resume.body.consent !== true) return reply({ error: 'Consent is required to save your resume.' }, 400)

  const { data, error } = await w.sb.from('saved_resumes').insert({
    user_id: w.user.id, title: resume.title, data: resume.data, template: resume.template, colour: resume.colour,
    consent_version: CONSENT_VERSION, consented_at: new Date().toISOString(),
  }).select('id').single()
  if (error?.code === 'P0001') return reply({ error: 'You already have 5 saved resumes. Delete one in My Resume first.' }, 409)
  if (isMissingTable(error)) return reply({ error: 'Saving is not available yet.' }, 503)
  if (error || !data) return reply({ error: 'Your resume could not be saved. Try again.' }, 500)
  return reply({ id: data.id }, 201)
}

/** DELETE: withdraw consent, which removes every saved copy. */
export async function DELETE(req: NextRequest) {
  const w = await writer(req)
  if ('error' in w) return w.error
  const { data, error } = await w.sb.rpc('withdraw_resume_consent', { p_version: CONSENT_VERSION })
  if (error) return reply({ error: 'Could not delete your saved resumes. Try again.' }, isMissingTable(error) ? 503 : 500)
  return reply({ deleted: data })
}
