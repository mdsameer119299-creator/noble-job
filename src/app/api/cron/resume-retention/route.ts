import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabaseAdmin } from '@/lib/supabase/admin'

/** Daily retention for resume-builder data — see docs/RESUME_BUILDER_ANALYTICS.md. */
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  // Fail closed in production, matching the other cron routes.
  const ok = secret ? req.headers.get('authorization') === `Bearer ${secret}` : process.env.NODE_ENV !== 'production'
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await (supabaseAdmin as unknown as SupabaseClient).rpc('purge_resume_builder_data')
  if (error) return NextResponse.json({ error: 'Retention run failed' }, { status: 500 })
  return NextResponse.json({ removed: data })
}
