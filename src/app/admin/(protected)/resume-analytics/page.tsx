import { requireRole } from '@/lib/auth/requireRole'
import { ResumeAnalytics } from '@/components/admin/resume-analytics/ResumeAnalytics'

export const dynamic = 'force-dynamic'

export default async function ResumeAnalyticsPage() {
  await requireRole('admin')
  return <ResumeAnalytics />
}
