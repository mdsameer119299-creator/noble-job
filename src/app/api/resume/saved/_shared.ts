import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/getUserProfile'
import { clientIp, isSameOrigin } from '@/lib/utils/requestGuards'
import { rateLimit } from '@/lib/utils/rateLimit'
import { parseDesign, sanitizeResume } from '@/lib/resume/builder/saved'

export const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export const isMissingTable = (error: { code?: string } | null) => error?.code === '42P01' || error?.code === 'PGRST205' || error?.code === 'PGRST202'
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The caller's own session client: row level security is what protects these rows. */
export async function session(): Promise<{ sb: SupabaseClient | null; user: User | null; eligible: boolean }> {
  const sb = (await createClient()) as unknown as SupabaseClient | null
  if (!sb) return { sb: null, user: null, eligible: false }
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return { sb, user: null, eligible: false }
  const profile = await getUserProfile(sb, user.id)
  return { sb, user, eligible: profile?.role === 'candidate' && profile.status === 'active' }
}

/** Shared checks for anything that changes data. */
export async function writer(req: NextRequest) {
  if (!isSameOrigin(req)) return { error: reply({ error: 'Forbidden' }, 403) } as const
  if (!rateLimit(`resume-save-ip:${clientIp(req)}`, 60, 60_000).success) return { error: reply({ error: 'Too many requests. Try again in a minute.' }, 429) } as const
  const { sb, user, eligible } = await session()
  if (!sb) return { error: reply({ error: 'Saving is not available right now.' }, 503) } as const
  if (!user) return { error: reply({ error: 'Sign in to continue.' }, 401) } as const
  return { sb, user, eligible } as const
}

/** Read and clean a save request. */
export async function readResume(req: NextRequest) {
  const raw = await req.text()
  if (raw.length > 80_000) return null
  let body: Record<string, unknown>
  try { body = JSON.parse(raw) } catch { return null }
  if (!body || typeof body !== 'object') return null
  const data = sanitizeResume(body.data)
  const design = parseDesign(body)
  if (!data || !design || !data.fullName.trim()) return null
  return { body, data, ...design, title: (data.targetRole.trim() || data.fullName.trim()).slice(0, 120) }
}
