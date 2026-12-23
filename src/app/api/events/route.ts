import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { analyticsEnvironment, BUILDER_PREFIX, parseBuilderEvent } from "@/lib/resume/analytics/schema"
import { isSameOrigin, clientIp } from "@/lib/utils/requestGuards"
import { rateLimit } from "@/lib/utils/rateLimit"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Json } from "@/types/supabase"

export const runtime = "nodejs"

/**
 * POST /api/events — first-party analytics sink for the acquisition funnel.
 *
 * Best-effort and FAIL-SAFE: it never throws and never blocks the client. It
 * persists to `analytics_events` when that table exists; if the table is absent
 * (migration not yet applied) or the DB is unreachable, it silently no-ops with
 * a 200 so tracking can never break a user flow or a deploy.
 *
 * Resume-builder events (`resume_builder_*`) take a stricter path: validated against an enumerated schema, rate
 * limited, stored without any account id, and written by the server only. See docs/RESUME_BUILDER_ANALYTICS.md.
 */

const ALLOWED = new Set([
  "resume_cta_opened",
  "resume_upload",
  "resume_parsed",
  "resume_score_generated",
  "resume_mode_selected",
  "resume_workspace_viewed",
  "resume_file_selected",
  "resume_build_method_selected",
  "resume_tailor_target_entered",
  "resume_signin_requested",
  "job_alert_subscribed",
  "first_application",
])

type Body = {
  event?: unknown
  props?: unknown
  path?: unknown
  sid?: unknown
  ts?: unknown
}

export async function POST(req: NextRequest) {
  // sendBeacon may send text/plain; parse defensively.
  let body: Body = {}
  try {
    body = (await req.json()) as Body
  } catch {
    try {
      body = JSON.parse(await req.text()) as Body
    } catch {
      return NextResponse.json({ ok: true })
    }
  }

  const event = typeof body.event === "string" ? body.event : ""
  if (event.startsWith(BUILDER_PREFIX)) return recordBuilderEvent(req, body)
  if (!ALLOWED.has(event)) return NextResponse.json({ ok: true }) // ignore unknown/noise

  if (!isSupabaseConfigured()) return NextResponse.json({ ok: true })

  try {
    const sb = await createClient()
    if (!sb) return NextResponse.json({ ok: true })
    const { data: { user } } = await sb.auth.getUser()
    await sb.from("analytics_events").insert({
      event,
      props: (body.props && typeof body.props === "object" ? body.props : {}) as Json,
      path: typeof body.path === "string" ? body.path.slice(0, 512) : null,
      session_id: typeof body.sid === "string" ? body.sid.slice(0, 128) : null,
      user_id: user?.id ?? null,
    })
  } catch {
    /* table missing / DB down → silently drop */
  }
  return NextResponse.json({ ok: true })
}

async function recordBuilderEvent(req: NextRequest, body: object) {
  const ignored = NextResponse.json({ ok: true })
  if (!isSameOrigin(req) || !isSupabaseAdminConfigured()) return ignored
  if (Number(req.headers.get("content-length") || 0) > 2048) return ignored
  // Generous because Indian mobile networks put many people behind one address.
  if (!rateLimit(`rb-events:${clientIp(req)}`, 300, 60_000).success) {
    return NextResponse.json({ ok: false }, { status: 429 })
  }
  const row = parseBuilderEvent(body, {
    userAgent: req.headers.get("user-agent") ?? "",
    headers: req.headers,
    environment: analyticsEnvironment(),
  })
  if (!row) return ignored
  try {
    // A repeat of the same dedupe key is skipped by the database, so counts cannot be inflated by reloads or clicks.
    await (supabaseAdmin as unknown as SupabaseClient)
      .from("analytics_events")
      .upsert(row, { onConflict: "dedupe_key", ignoreDuplicates: true })
  } catch {
    /* table not migrated / DB down → silently drop */
  }
  return ignored
}
