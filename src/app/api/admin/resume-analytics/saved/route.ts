import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireAdminApi } from '@/lib/auth/verifyAdminApi'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Resumes candidates agreed to save. Read with the administrator's own session, so RLS applies. */
export async function GET() {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const sb = (await createClient()) as unknown as SupabaseClient
  const { data, error } = await sb.from('saved_resumes')
    .select('id, title, name:data->>fullName, template, consented_at, updated_at')
    .order('updated_at', { ascending: false }).limit(100)
  if (error) return NextResponse.json({ error: 'Saved resumes are not available.' }, { status: 503 })
  return NextResponse.json({ resumes: data }, { headers: { 'Cache-Control': 'private, no-store' } })
}
