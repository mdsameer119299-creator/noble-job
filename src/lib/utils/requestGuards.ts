/** Small request checks shared by the public resume-builder endpoints. */
type HasHeaders = { headers: { get(name: string): string | null } }

/** Browsers send Origin on POST/PUT/DELETE; reject a different site's. */
export function isSameOrigin(req: HasHeaders): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  try { return new URL(origin).host === host } catch { return false }
}

export const clientIp = (req: HasHeaders) =>
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
