-- Rollback for 20261223000001_resume_builder_analytics.sql.
-- DESTROYS saved resumes, consent records and builder analytics. Export first if any of it must be kept.
BEGIN;
DROP FUNCTION IF EXISTS public.purge_resume_builder_data();
DROP FUNCTION IF EXISTS public.resume_builder_report(date, date, text, text);
DROP FUNCTION IF EXISTS public.withdraw_resume_consent(text);
DROP TABLE IF EXISTS public.saved_resumes;
DROP TABLE IF EXISTS public.resume_consents;
DROP FUNCTION IF EXISTS public.saved_resumes_limit();
DROP FUNCTION IF EXISTS public.saved_resumes_record_consent();
DELETE FROM public.analytics_events WHERE event LIKE 'resume\_builder\_%';
DROP INDEX IF EXISTS public.uq_analytics_events_dedupe;
DROP INDEX IF EXISTS public.idx_analytics_events_builder;
ALTER TABLE public.analytics_events DROP CONSTRAINT IF EXISTS analytics_events_builder_anonymous;
ALTER TABLE public.analytics_events
  DROP COLUMN IF EXISTS creation_id, DROP COLUMN IF EXISTS environment, DROP COLUMN IF EXISTS device,
  DROP COLUMN IF EXISTS source, DROP COLUMN IF EXISTS source_host, DROP COLUMN IF EXISTS template,
  DROP COLUMN IF EXISTS colour, DROP COLUMN IF EXISTS education_level, DROP COLUMN IF EXISTS candidate_type,
  DROP COLUMN IF EXISTS country, DROP COLUMN IF EXISTS region, DROP COLUMN IF EXISTS dedupe_key;
COMMIT;
