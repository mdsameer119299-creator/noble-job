import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireAdminApi } from '@/lib/auth/verifyAdminApi'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** One consented resume. Every view is written to resume_access_log first; no log, no view. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const sb = (await createClient()) as unknown as SupabaseClient
  const { data } = await sb.from('saved_resumes')
    .select('id, user_id, title, data, template, colour, consented_at, consent_version, updated_at').eq('id', id).maybeSingle()
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const admin = supabaseAdmin as unknown as SupabaseClient
  const { data: candidate } = await admin.from('candidates').select('id').eq('user_id', data.user_id).maybeSingle()
  const logged = candidate && !(await admin.from('resume_access_log')
    .insert({ candidate_id: candidate.id, accessed_by_user_id: auth.user.id, accessor_role: 'admin' })).error
  if (!logged) return NextResponse.json({ error: 'This view could not be recorded, so it was not opened.' }, { status: 500 })

  const { user_id: _omit, ...resume } = data
  return NextResponse.json({ resume }, { headers: { 'Cache-Control': 'private, no-store' } })
}
