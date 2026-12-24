'use client'
import Link from 'next/link'
import { useState } from 'react'
import type { Job } from '@/types/job'
import { Badge } from '@/components/ui/Badge'
import { JobStatusBadge } from '@/components/shared/JobStatusBadge'
import { isActiveStatus, ARCHIVED_ALT_LABEL, nonGenuineListingLabel } from '@/lib/config/jobStrategy'
import { classifyProvenance, isGenuine } from '@/lib/jobs/provenance'
import { privateCardLink } from '@/lib/jobs/privateCardLink'
import { isActionableJob, displayValue } from '@/lib/jobs/renderable'
import { formatSalary, formatDate } from '@/lib/utils/formatters'
import { ApplicationModal } from './ApplicationModal'
import { applyStateFor } from '@/lib/jobs/applyRoute'
import { TruncatedLocationPill } from './TruncatedLocationPill'

interface JobCardProps { job: Job; onSave?: (id: string) => void }

const TITLE_STYLE = { fontFamily: 'Playfair Display,serif', fontWeight: 800, fontSize: 16, color: '#0d1f4e', textDecoration: 'none', lineHeight: 1.3, display: 'block' } as const
const SECONDARY_CTA_STYLE = { background: '#f1f5f9', color: '#64748b', border: '1.5px solid #cbd5e1', padding: '8px 18px', borderRadius: 9, fontWeight: 800, fontSize: 13, textDecoration: 'none', display: 'inline-block' } as const

export function JobCard({ job, onSave }: JobCardProps) {
  const initials = job.company?.slice(0, 2).toUpperCase() || 'NJ'
  const isArchived = job.jobStatus === 'ARCHIVED_JOB'
  const genuine = isGenuine(job)
  // A currently-open role may present "Apply Now" — EXCEPT generated demo
  // (SYNTHETIC) rows: an application to one would go nowhere, yet the candidate
  // would be told it was submitted. Those show a "Sample listing" state instead.
  const isSample = classifyProvenance(job) === 'SYNTHETIC'
  // …and only when the record is ACTIONABLE (complete, genuine, open) AND its application is
  // delivered to an employer through NobleJob (the "employer" apply state). An external-source
  // job has no on-site apply: its card shows "View Details", where the honest link to the
  // source's own application page lives; an info-only record has no apply action at all.
  const apply = applyStateFor('private', job, job.company)
  const canApply = isActiveStatus(job.jobStatus) && !isSample && (apply.kind === 'employer' || apply.kind === 'external') && isActionableJob(job, 'private')
  // Where the card links (privateCardLink): an employer-owned genuine job → its internal detail page;
  // a live third-party (Himalayas) job → ONLY its own validated source URL in a new tab — it has no
  // detail page here, so an internal path would be a 404; with no valid URL it is not linked at all;
  // synthetic/demo rows get no detail link, so no dofollow discovery link is emitted.
  const link = privateCardLink(job)
  const detailHref = link.kind === 'internal' ? link.href : null
  // Non-genuine cards stay interactive via a "Similar Jobs" path to the (real,
  // indexable) category listing — never a link to a synthetic detail URL.
  const similarHref = `/jobs/private${job.cat ? `?category=${encodeURIComponent(job.cat)}` : ''}`
  const [applyOpen, setApplyOpen] = useState(false)
  const [applied, setApplied] = useState(false)
  const locationValue = displayValue(job.location)
  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #e2e8f0', padding: '18px 20px', transition: 'all .2s', boxShadow: '0 2px 12px rgba(24,71,212,.06)' }}
      className="hover:shadow-card-hover hover:-translate-y-0.5">
      <div style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
        {/* Logo */}
        <div style={{ width: 52, height: 52, borderRadius: 12, background: job.color || '#1847d4', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 16, flexShrink: 0 }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
            {link.kind === 'unavailable' ? (
              <span style={TITLE_STYLE}>{job.title}</span>
            ) : link.kind === 'external' ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" style={TITLE_STYLE} className="hover:text-noble-blue">
                {job.title}
              </a>
            ) : (
              <Link href={detailHref || similarHref} style={TITLE_STYLE} className="hover:text-noble-blue">
                {job.title}
              </Link>
            )}
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
              {job.jobStatus && (
                <JobStatusBadge
                  status={!genuine && !isArchived ? 'ARCHIVED_JOB' : job.jobStatus}
                  label={
                    !genuine && !isArchived
                      ? nonGenuineListingLabel(job)
                      : isArchived && parseInt(job.id.replace(/\D/g, ''), 10) % 2 === 0
                        ? ARCHIVED_ALT_LABEL
                        : undefined
                  }
                />
              )}
              {!isArchived && genuine && job.badge && <Badge variant={job.badge === 'Hot' ? 'hot' : 'new'}>{job.badge}</Badge>}
            </div>
          </div>
          <div style={{ fontSize: 13.5, color: '#374151', fontWeight: 600, marginTop: 2 }}>{job.company}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {/* Location gets its own truncating/expandable pill: a Himalayas live job's
            location can be a long "/"-joined list of eligible countries (see
            TruncatedLocationPill's doc comment) that would otherwise overflow the
            card as one unbroken pill. */}
        {locationValue && <TruncatedLocationPill icon="📍" value={locationValue} />}
        {[
          { icon: '💼', label: displayValue(job.type || job.job_type) },
          { icon: '📊', label: displayValue(job.exp) },
          { icon: '💰', label: displayValue(job.salary || formatSalary((job as any).salary_min, (job as any).salary_max)) },
        ].filter(t => t.label).map((t, i) => (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f0f4ff', color: '#374151', padding: '5px 11px', borderRadius: 20, fontSize: 12.5, fontWeight: 600 }}>
            {t.icon} {t.label}
          </span>
        ))}
      </div>
      {job.skills?.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
          {job.skills.slice(0, 4).map(s => (
            <span key={s} style={{ background: '#eff6ff', color: '#1847d4', border: '1px solid #bfdbfe', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{s}</span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 12, color: '#9ca3af' }}>
          {isArchived
            ? `🗄 Archived Vacancy · ${job.source || 'Reference'}`
            : !genuine
              ? `📄 ${nonGenuineListingLabel(job)}`
              : [
                  // An external-source card names its SOURCE; it never says "Verified" (that label is employer-evidence only).
                  link.kind === 'external' || link.kind === 'unavailable' ? '🌐 via ' + (displayValue(job.source)?.replace(/\s*\((?:verified[^)]*)\)/i, '') || 'external source') : '✅ ' + (displayValue(job.source) || 'Listed'),
                  formatDate((job as any).posted_at || job.posted || ''),
                ].filter(Boolean).join(' · ')}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          {onSave && (
            <button onClick={() => onSave(job.id)} style={{ background: 'transparent', border: '1.5px solid #e2e8f0', color: '#6b7280', padding: '7px 12px', borderRadius: 9, fontSize: 18, cursor: 'pointer' }}>🔖</button>
          )}
          {canApply ? (
            <button type="button" onClick={() => setApplyOpen(true)} disabled={applied}
              style={{ background: applied ? '#15803d' : '#1847d4', color: '#fff', padding: '8px 18px', borderRadius: 9, fontWeight: 800, fontSize: 13, border: 'none', cursor: applied ? 'not-allowed' : 'pointer', display: 'inline-block' }}>
              {applied ? 'Applied ✓' : 'Apply Now →'}
            </button>
          ) : link.kind === 'external' ? (
            <a href={link.href} target="_blank" rel="noopener noreferrer" style={SECONDARY_CTA_STYLE}>
              View on source ↗
            </a>
          ) : link.kind === 'unavailable' ? null : (
            <Link href={detailHref || similarHref} style={SECONDARY_CTA_STYLE}>
              {detailHref ? 'View Details' : 'Similar Jobs →'}
            </Link>
          )}
        </div>
      </div>

      <ApplicationModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        jobId={job.id}
        source={job.source}
        sourceUrl={job.applyUrl || job.apply_url}
        board="private"
        title={job.title}
        company={job.company}
        location={job.location}
        salary={job.salary}
        onApplied={() => setApplied(true)}
      />
    </div>
  )
}
