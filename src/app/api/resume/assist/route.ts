import { NextRequest, NextResponse } from 'next/server'
import { generateText, isAiConfigured } from '@/lib/ai/provider'
import { ASSIST_SYSTEM, assistPrompt, parseAssistReply, readAssistRequest } from '@/lib/resume/builder/assist'
import { rateLimit } from '@/lib/utils/rateLimit'
import { clientIp, isSameOrigin } from '@/lib/utils/requestGuards'

/**
 * Optional AI drafting for the resume builder. Off unless a server-side AI key is set; the builder's own
 * suggestions work without it. Nothing is stored or logged here.
 *
 * Cost controls: 5 requests per address per hour, AI_DAILY_LIMIT requests a day (default 200) and a capped
 * reply. The counters are held in memory, per server instance, so also set a spending limit with the provider.
 */
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET() {
  return NextResponse.json({ available: isAiConfigured() })
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: NextRequest) {
  if (!isAiConfigured()) return fail('AI drafting is not available.', 503)
  if (!isSameOrigin(req)) return fail('Request not allowed.', 403)
  if (Number(req.headers.get('content-length') || 0) > 8000) return fail('Too much text.', 413)

  const body = (await req.json().catch(() => null)) as { consent?: unknown; request?: unknown } | null
  if (body?.consent !== true) return fail('Consent is required.', 400)
  const request = readAssistRequest(body.request)
  if (!request) return fail('Enter a job role first.', 400)

  if (!rateLimit(`rb-assist:${clientIp(req)}`, 5, 3_600_000).success) return fail('Please try again later.', 429)
  const daily = Number(process.env.AI_DAILY_LIMIT) || 200
  if (!rateLimit('rb-assist:all', daily, 86_400_000).success) return fail('AI drafting is busy today.', 429)

  const reply = await generateText(assistPrompt(request), { system: ASSIST_SYSTEM, maxTokens: 900, timeoutMs: 25_000 })
  const drafts = reply ? parseAssistReply(reply, request) : null
  return drafts ? NextResponse.json(drafts) : fail('AI drafting did not work this time.', 502)
}
