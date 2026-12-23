import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { ResumeWorkspaceShell } from '@/components/resume/ResumeWorkspaceShell'

// Resume AI workspace (pre-engine). Kept noindex,nofollow and out of the sitemap
// (the sitemap enumerates a static allowlist that does not include this route).
export const metadata: Metadata = buildPageMetadata({
  title: 'Free Resume Builder — Noble Job',
  description: 'Build a professional CV for free from your basic details. Preview and save as PDF without creating an account — no paid AI or sign-up required.',
  path: '/resume/build',
  noIndex: true,
})

export default function ResumeBuildPage() {
  return <ResumeWorkspaceShell mode="build" />
}
