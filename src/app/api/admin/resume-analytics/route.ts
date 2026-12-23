import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireAdminApi } from '@/lib/auth/verifyAdminApi'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { analyticsEnvironment } from '@/lib/resume/analytics/schema'
import { breakdownCsv, parseRange, trendCsv, type Report } from '@/lib/resume/analytics/report'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Aggregate resume-builder statistics (admins only). `?format=csv&section=trend|breakdown` downloads them. */
export async function GET(req: NextRequest) {
  const auth = await requireAdminApi()
  if (auth.error) return auth.error
  const sp = req.nextUrl.searchParams
  const range = parseRange(sp)
  if (!range) return NextResponse.json({ error: 'Choose a valid date range of up to two years.' }, { status: 400 })
  const environment = analyticsEnvironment()
  const { data, error } = await (supabaseAdmin as unknown as SupabaseClient).rpc('resume_builder_report', {
    p_from: range.from, p_to: range.to, p_bucket: range.bucket, p_environment: environment,
  })
  if (error || !data) {
    const missing = error?.code === 'PGRST202' || error?.code === '42883'
    return NextResponse.json(
      { error: missing ? 'The analytics database migration has not been applied yet.' : 'Could not load the statistics.' },
      { status: missing ? 503 : 500 })
  }
  const report = data as Report
  if (sp.get('format') === 'csv') {
    const section = sp.get('section') === 'breakdown' ? 'breakdown' : 'trend'
    return new NextResponse(section === 'trend' ? trendCsv(report) : breakdownCsv(report, range), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="resume-builder-${section}-${range.from}-to-${range.to}.csv"`,
        'Cache-Control': 'private, no-store',
      },
    })
  }
  return NextResponse.json({ ...range, environment, report }, { headers: { 'Cache-Control': 'private, no-store' } })
}
