'use client'

import { useEffect, useMemo, useState } from 'react'
import type { ChartConfiguration } from 'chart.js'
import { useChart } from '@/hooks/useChart'
import { conversionRate, type Bucket, type Report } from '@/lib/resume/analytics/report'
import { colourName, educationName, placeName, plainName, swatch, templateName } from './labels'
import { SavedResumeViewer } from './SavedResumeViewer'

/** Chart series: fixed order, checked for colour-blind separation. A table view carries the same numbers. */
const SERIES = [
  { key: 'visitors', label: 'Unique visitors', colour: '#257de0' },
  { key: 'started', label: 'Resumes started', colour: '#f47230' },
  { key: 'completed', label: 'Resumes completed', colour: '#00b894' },
  { key: 'downloads', label: 'PDF downloads', colour: '#f2a600' },
] as const

const isoDay = (d: Date) => new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10)
const daysAgo = (n: number) => isoDay(new Date(Date.now() - n * 86_400_000))
const PRESETS = [{ label: '7 days', days: 7 }, { label: '30 days', days: 30 }, { label: '90 days', days: 90 }, { label: '12 months', days: 365 }]

export function ResumeAnalytics() {
  const [tab, setTab] = useState<'stats' | 'saved'>('stats')
  const [range, setRange] = useState({ from: daysAgo(29), to: daysAgo(0) })
  const [bucket, setBucket] = useState<Bucket>('day')
  const [report, setReport] = useState<Report | null>(null)
  const [environment, setEnvironment] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const query = `from=${range.from}&to=${range.to}&bucket=${bucket}`

  useEffect(() => {
    let current = true
    setLoading(true)
    setError('')
    fetch(`/api/admin/resume-analytics?${query}`, { cache: 'no-store' })
      .then(async res => {
        const json = await res.json().catch(() => ({}))
        if (!current) return
        if (!res.ok) { setReport(null); setError(json.error || 'Could not load the statistics.') } else { setReport(json.report); setEnvironment(json.environment) }
      })
      .catch(() => current && setError('Could not load the statistics.'))
      .finally(() => current && setLoading(false))
    return () => { current = false }
  }, [query])

  return (
    <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
      <h1 style={{ fontFamily: 'Playfair Display,serif', fontWeight: 900, color: '#0d1f4e', fontSize: 28, margin: 0 }}>Resume Builder Analytics</h1>
      <div role="tablist" style={{ display: 'flex', gap: 8 }}>
        {([['stats', 'Statistics'], ['saved', 'Saved resumes']] as const).map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} type="button" style={chip(tab === key)} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'saved' ? <SavedResumeViewer /> : (
        <>
          <div style={{ ...card, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end' }}>
            {PRESETS.map(p => (
              <button key={p.days} type="button" style={chip(range.from === daysAgo(p.days - 1) && range.to === daysAgo(0))}
                onClick={() => setRange({ from: daysAgo(p.days - 1), to: daysAgo(0) })}>{p.label}</button>
            ))}
            <label style={field}>From<input type="date" style={input} value={range.from} max={range.to} onChange={e => e.target.value && setRange(r => ({ ...r, from: e.target.value }))} /></label>
            <label style={field}>To<input type="date" style={input} value={range.to} min={range.from} max={daysAgo(0)} onChange={e => e.target.value && setRange(r => ({ ...r, to: e.target.value }))} /></label>
            <label style={field}>Group by
              <select style={input} value={bucket} onChange={e => setBucket(e.target.value as Bucket)}>
                <option value="day">Day</option><option value="week">Week</option><option value="month">Month</option>
              </select>
            </label>
            <span style={{ flex: 1 }} />
            <a style={chip(false)} href={`/api/admin/resume-analytics?${query}&format=csv&section=trend`}>Export trend CSV</a>
            <a style={chip(false)} href={`/api/admin/resume-analytics?${query}&format=csv&section=breakdown`}>Export breakdown CSV</a>
          </div>
          {error && <p role="alert" style={{ ...card, color: '#be123c', fontWeight: 700, margin: 0 }}>{error}</p>}
          {loading && !report && <p style={{ color: '#64748b' }}>Loading…</p>}
          {report && <Statistics report={report} bucket={bucket} environment={environment} />}
        </>
      )}
    </div>
  )
}

function Statistics({ report, bucket, environment }: { report: Report; bucket: Bucket; environment: string }) {
  const t = report.totals
  const [asTable, setAsTable] = useState(false)
  const config = useMemo<ChartConfiguration>(() => ({
    type: 'line',
    data: {
      labels: report.trend.map(p => periodLabel(p.bucket, bucket)),
      datasets: SERIES.map(s => ({
        label: s.label, data: report.trend.map(p => p[s.key]), borderColor: s.colour, backgroundColor: s.colour,
        borderWidth: 2, tension: 0, pointRadius: report.trend.length > 45 ? 0 : 3, pointHoverRadius: 6,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, color: '#334155' } } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f7' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } } },
    },
  }), [report, bucket])

  const tiles = [
    ['Visitors', t.visitors], ['Resumes started', t.started], ['Resumes completed', t.completed],
    ['PDF downloads', t.downloads], ['Visitor to completed', `${conversionRate(t)}%`],
  ] as const

  return (
    <>
      {environment !== 'production' && <p style={{ margin: 0, fontSize: 12.5, color: '#92400e' }}>Showing {environment} data only. Production figures appear on the live site.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
        {tiles.map(([label, value]) => (
          <div key={label} data-testid={`tile-${label}`} style={card}>
            <div style={{ fontSize: 12.5, color: '#64748b' }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#0d1f4e' }}>{value}</div>
          </div>
        ))}
      </div>

      <section style={card} aria-label="Trend">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <h2 style={heading}>Trend by {bucket}</h2>
          <button type="button" style={chip(asTable)} onClick={() => setAsTable(v => !v)}>{asTable ? 'Show chart' : 'Show table'}</button>
        </div>
        {asTable ? (
          <div style={{ maxHeight: 320, overflow: 'auto' }}>
            <table style={tableStyle}>
              <thead><tr><th style={th}>Period</th>{SERIES.map(s => <th key={s.key} style={thNum}>{s.label}</th>)}</tr></thead>
              <tbody>{report.trend.map(p => <tr key={p.bucket}><td style={td}>{periodLabel(p.bucket, bucket)}</td>{SERIES.map(s => <td key={s.key} style={tdNum}>{p[s.key]}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : <TrendCanvas config={config} />}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12 }}>
        <Bars title="Steps reached" rows={[['Visited', t.visitors], ['Started', t.started], ['Education completed', t.education], ['Preview generated', t.previewed], ['Completed', t.completed]].map(([label, value]) => ({ label: String(label), value: Number(value) }))} />
        <Bars title="Popular templates" note="Resumes downloaded with each design" rows={report.templates.map(d => ({ label: templateName(d.key), value: d.downloaded, extra: `${d.selected} selected` }))} />
        <Bars title="Popular colour themes" note="Resumes downloaded in each colour" rows={report.colours.map(d => ({ label: colourName(d.key), value: d.downloaded, extra: `${d.selected} selected`, dot: swatch(d.key) }))} />
        <Bars title="Fresher or experienced" rows={report.candidateTypes.map(c => ({ label: plainName(c.key), value: c.count }))} />
        <Bars title="Education level" rows={report.education.map(c => ({ label: educationName(c.key), value: c.count }))} />
        <Bars title="Device" note="Unique visitors" rows={report.devices.map(c => ({ label: plainName(c.key), value: c.count }))} />
        <Bars title="Traffic source" note="Unique visitors" rows={report.sources.map(c => ({ label: plainName(c.key), value: c.count }))} />
        <Bars title="Top referring sites" rows={report.referrers.map(c => ({ label: c.key, value: c.count }))} />
        <Bars title="Country and state" note="Approximate, from the network address. Small groups are combined." rows={report.places.map(p => ({ label: placeName(p.country, p.region), value: p.visitors }))} />
        <Bars title="Saving and photos" rows={[
          { label: 'Agreed to save', value: t.saveAccepted }, { label: 'Declined saving', value: t.saveDeclined },
          { label: 'Added a photo', value: t.photoAdded }, { label: 'Downloaded without photo', value: t.photoSkipped },
          { label: 'Saved resumes held now', value: report.savedResumes },
        ]} />
      </div>
      <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>
        Days are India time. “Completed” and “PDF downloads” count the moment the print or save-as-PDF window is opened; browsers do not report whether a file was then saved. Visitors who switch statistics off are not counted.
      </p>
    </>
  )
}

function TrendCanvas({ config }: { config: ChartConfiguration }) {
  const ref = useChart(config)
  return <div style={{ height: 300, position: 'relative' }}><canvas ref={ref} role="img" aria-label="Visitors, resumes started, completed and downloads over time" /></div>
}

/** Ranked horizontal bars in one colour; every value is written out. */
function Bars({ title, note, rows }: { title: string; note?: string; rows: { label: string; value: number; extra?: string; dot?: string }[] }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <section style={card} aria-label={title}>
      <h2 style={heading}>{title}</h2>
      {note && <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>{note}</p>}
      {rows.length === 0 ? <p style={{ color: '#94a3b8', fontSize: 13 }}>No data in this range.</p> : (
        <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 8 }}>
          {rows.map(r => (
            <li key={r.label} title={`${r.label}: ${r.value}${r.extra ? ` (${r.extra})` : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5, color: '#334155' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  {r.dot && <span aria-hidden style={{ width: 10, height: 10, borderRadius: '50%', background: r.dot, flex: 'none' }} />}
                  {r.label}
                </span>
                <span style={{ whiteSpace: 'nowrap' }}><strong>{r.value}</strong>{r.extra && <span style={{ color: '#94a3b8' }}> · {r.extra}</span>}</span>
              </div>
              <div style={{ background: '#eef2f7', borderRadius: 4, height: 8, marginTop: 3 }}>
                <div style={{ width: `${(r.value / max) * 100}%`, background: '#257de0', height: 8, borderRadius: 4 }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function periodLabel(iso: string, bucket: Bucket) {
  const d = new Date(`${iso}T00:00:00Z`)
  const text = d.toLocaleDateString('en-IN', bucket === 'month' ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return bucket === 'week' ? `Week of ${text}` : text
}

const card = { background: '#fff', borderRadius: 14, border: '1.5px solid #e2e8f0', padding: 16, minWidth: 0 } as const
const heading = { fontSize: 15, fontWeight: 900, color: '#0d1f4e', margin: 0 } as const
const chip = (on: boolean) => ({ border: `1.5px solid ${on ? '#1847d4' : '#e2e8f0'}`, background: on ? '#eff6ff' : '#fff', color: on ? '#1847d4' : '#334155', borderRadius: 9, padding: '8px 12px', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', textDecoration: 'none' }) as const
const field = { display: 'grid', gap: 3, fontSize: 11.5, color: '#64748b' } as const
const input = { border: '1.5px solid #e2e8f0', borderRadius: 9, padding: '6px 8px', fontSize: 13, background: '#fff' } as const
const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' } as const
const th = { textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid #e2e8f0', color: '#64748b' } as const
const thNum = { ...th, textAlign: 'right' } as const
const td = { padding: '5px 8px', borderBottom: '1px solid #f1f5f9' } as const
const tdNum = { ...td, textAlign: 'right' } as const
