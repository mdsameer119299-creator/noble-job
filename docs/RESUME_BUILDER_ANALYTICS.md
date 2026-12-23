# Resume builder analytics and saved resumes

## Events (`analytics_events`, names start `resume_builder_`)

| Event | When | Counted once per |
|---|---|---|
| `resume_builder_visit` | builder page opened | visitor per India day |
| `resume_builder_started` | first thing typed | resume |
| `resume_builder_education_completed` | education section left, or preview, with a valid qualification | resume |
| `resume_builder_experience_added` / `_skipped` | preview generated with / without experience | resume |
| `resume_builder_template_selected` | design picked, and the design shown at preview | resume and template |
| `resume_builder_colour_selected` | colour picked, and the colour shown at preview | resume and colour |
| `resume_builder_photo_added` / `_skipped` | photo chosen / downloaded without one (not the ATS design) | resume |
| `resume_builder_preview_generated` | preview shown | resume |
| `resume_builder_pdf_downloaded` | print / save-as-PDF window opened | resume, template and colour |
| `resume_builder_completed` | first such download | resume |
| `resume_builder_save_accepted` / `_declined` | saved with consent / "No thanks" | resume |

Browsers do not report whether a PDF was actually saved, so downloads mean the window was opened. Editing an already saved
resume is not counted as a new resume.

Each row has: server timestamp, random visitor id (`session_id`), random per-resume id (`creation_id`), environment, device
category, and where relevant template, colour, education level and fresher/experienced. Visits also carry a traffic source
category, referring host name, country and state. No city, IP address, user agent, account id or typed text is stored; a
database constraint refuses an account id or free-form properties on these rows.

## Tables, access and functions (migration `20261223000001`)

| Object | Anonymous | Signed-in candidate | Admin | Server (service role) |
|---|---|---|---|---|
| `analytics_events` | none | none | through the admin API only | insert, report, purge |
| `saved_resumes` | none | own rows: read, add (active candidate, max 5), edit, delete | read | yes |
| `resume_consents` | none | own rows: read, add a withdrawal | read | yes |
| `resume_builder_report()` | none | none | through the admin API only | execute |
| `purge_resume_builder_data()` | none | none | none | execute |
| `withdraw_resume_consent()` | none | execute (affects own data) | execute (own data) | - |

Policies: `saved_resumes_select_own`, `saved_resumes_select_admin`, `saved_resumes_insert_own`, `saved_resumes_update_own`,
`saved_resumes_delete_own`, `resume_consents_select_own`, `resume_consents_select_admin`, `resume_consents_insert_withdraw`.
Each admin view of a saved resume is written to `resume_access_log` before it is shown.

## Retention and deletion

- Builder events: deleted after 13 months.
- Saved resumes: deleted 24 months after their last change (recorded as `expired`).
- Candidate delete or withdraw: immediate. Account deletion removes resumes and consent records.
- The daily job `/api/cron/resume-retention` (in `vercel.json`, needs `CRON_SECRET`) applies the first two. If production is
  not on Vercel, call it from another scheduler with `Authorization: Bearer $CRON_SECRET`.
- Database backups keep deleted rows until the backup itself expires.

## Abuse protection

Server-side allow-list validation, same-origin check, 2 KB event limit, per-address rate limits (held in memory per server
instance, so not a hard global limit), crawler filtering, database dedupe keys, size and count limits on saved resumes.

## Applying

Apply `supabase/migrations/20261223000001_resume_builder_analytics.sql` in the Supabase SQL editor, or with the CLI after
reading `docs/MIGRATION_HISTORY.md` (another migration is also pending). Undo with the matching file in `supabase/rollbacks/`,
which deletes saved resumes and builder statistics. Preview and production deployments currently use the same database;
rows are labelled by environment and each dashboard shows only its own.

Until the migration is applied the builder works as before, events are dropped, the save option stays hidden and the admin
page says the migration is missing.

## Open decisions for the owner (not legal advice)

The DPDP Rules 2025 obligations on notice and consent apply from May 2027. Ask a lawyer to confirm: whether the anonymous
statistics need opt-in consent rather than the current opt-out; handling of visitors under 18 (the builder is used by
10th-pass candidates); the two retention periods; and the privacy-policy wording and grievance contact.

## Tests

- `npm run test:resume-analytics` - validation, dedupe keys, privacy filtering, CSV, sanitising (runs in CI).
- `npm run test:resume-db` - RLS, constraints, report figures and retention on a throwaway local Postgres.
