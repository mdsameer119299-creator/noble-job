import { NextRequest } from 'next/server'
import { readResume, reply, session, UUID, writer } from '../_shared'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
type Params = { params: Promise<{ id: string }> }
const notFound = () => reply({ error: 'Saved resume not found.' }, 404)

/** Every query filters on the caller's id as well as relying on RLS. */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const { sb, user } = await session()
  if (!sb) return reply({ error: 'Saving is not available right now.' }, 503)
  if (!user) return reply({ error: 'Sign in to open your saved resume.' }, 401)
  if (!UUID.test(id)) return notFound()
  const { data } = await sb.from('saved_resumes')
    .select('id, title, data, template, colour, consented_at, consent_version, created_at, updated_at')
    .eq('id', id).eq('user_id', user.id).maybeSingle()
  return data ? reply({ resume: data }) : notFound()
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params
  const w = await writer(req)
  if ('error' in w) return w.error
  if (!w.eligible) return reply({ error: 'Saving is available to verified job-seeker accounts.' }, 403)
  if (!UUID.test(id)) return notFound()
  const resume = await readResume(req)
  if (!resume) return reply({ error: 'Check the resume details and try again.' }, 400)
  const { data, error } = await w.sb.from('saved_resumes')
    .update({ title: resume.title, data: resume.data, template: resume.template, colour: resume.colour })
    .eq('id', id).eq('user_id', w.user.id).select('id')
  if (error) return reply({ error: 'Your changes could not be saved. Try again.' }, 500)
  return data?.length ? reply({ id }) : notFound()
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { id } = await params
  const w = await writer(req)
  if ('error' in w) return w.error
  if (!UUID.test(id)) return notFound()
  const { data, error } = await w.sb.from('saved_resumes').delete().eq('id', id).eq('user_id', w.user.id).select('id')
  if (error) return reply({ error: 'Could not delete. Try again.' }, 500)
  return data?.length ? reply({ deleted: 1 }) : notFound()
}
