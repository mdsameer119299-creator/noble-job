-- ============================================================================
-- Resume builder analytics and consented resume storage.
--
--   1. Extends the existing public.analytics_events table with anonymous,
--      enumerated columns for builder events (no second analytics system).
--   2. public.saved_resumes   - resume copies the candidate asked us to keep.
--   3. public.resume_consents - append-only record of consent and withdrawal.
--   4. Reporting and retention functions, callable by the service role only.
--
-- ADDITIVE · IDEMPOTENT · REVERSIBLE (supabase/rollbacks). NOT applied to
-- production by the pull request that adds it.
-- ============================================================================

BEGIN;

-- 1. Builder events ----------------------------------------------------------
ALTER TABLE public.analytics_events
  ADD COLUMN IF NOT EXISTS creation_id     UUID,
  ADD COLUMN IF NOT EXISTS environment     TEXT,
  ADD COLUMN IF NOT EXISTS device          TEXT,
  ADD COLUMN IF NOT EXISTS source          TEXT,
  ADD COLUMN IF NOT EXISTS source_host     TEXT,
  ADD COLUMN IF NOT EXISTS template        TEXT,
  ADD COLUMN IF NOT EXISTS colour          TEXT,
  ADD COLUMN IF NOT EXISTS education_level TEXT,
  ADD COLUMN IF NOT EXISTS candidate_type  TEXT,
  ADD COLUMN IF NOT EXISTS country         TEXT,
  ADD COLUMN IF NOT EXISTS region          TEXT,
  ADD COLUMN IF NOT EXISTS dedupe_key      TEXT;

-- Builder events are anonymous: the database itself refuses an account id or free-form properties on them.
ALTER TABLE public.analytics_events DROP CONSTRAINT IF EXISTS analytics_events_builder_anonymous;
ALTER TABLE public.analytics_events ADD CONSTRAINT analytics_events_builder_anonymous CHECK (
  event NOT LIKE 'resume\_builder\_%' OR (
    user_id IS NULL
    AND props = '{}'::jsonb
    AND environment IN ('production', 'preview', 'development')
    AND dedupe_key IS NOT NULL
    AND (device IS NULL OR device IN ('mobile', 'tablet', 'desktop'))
    AND (source IS NULL OR source IN ('direct', 'search', 'social', 'referral', 'campaign', 'internal'))
    AND (source_host IS NULL OR source_host ~ '^[a-z0-9._-]{1,80}$')
    AND (template IS NULL OR template IN ('executive', 'modern', 'corporate', 'creative'))
    AND (colour IS NULL OR colour ~ '^[a-z]{1,20}$')
    AND (education_level IS NULL OR education_level IN ('secondary', 'senior', 'diploma', 'graduation', 'postgraduation', 'doctorate'))
    AND (candidate_type IS NULL OR candidate_type IN ('fresher', 'experienced'))
    AND (country IS NULL OR country ~ '^[A-Z]{2}$')
    AND (region IS NULL OR region ~ '^[A-Z0-9]{1,3}$')
  )
);

-- One row per dedupe key, so reloads and repeated clicks cannot inflate counts. NULLs (older events) never clash.
CREATE UNIQUE INDEX IF NOT EXISTS uq_analytics_events_dedupe ON public.analytics_events (dedupe_key);
CREATE INDEX IF NOT EXISTS idx_analytics_events_builder ON public.analytics_events (environment, created_at)
  WHERE event LIKE 'resume\_builder\_%';

-- RLS stays enabled with no anon/authenticated policy: only the server (service role) reads or writes.
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- 2. Saved resumes (explicit consent only) -----------------------------------
CREATE TABLE IF NOT EXISTS public.saved_resumes (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title           TEXT        NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  data            JSONB       NOT NULL CHECK (
                    jsonb_typeof(data) = 'object' AND NOT (data ? 'photo') AND octet_length(data::text) <= 60000),
  template        TEXT        NOT NULL CHECK (template IN ('executive', 'modern', 'corporate', 'creative')),
  colour          TEXT        CHECK (colour IS NULL OR colour ~ '^(#[0-9a-f]{6}|[a-z]{1,20})$'),
  consent_version TEXT        NOT NULL CHECK (char_length(consent_version) BETWEEN 1 AND 40),
  consented_at    TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_saved_resumes_user ON public.saved_resumes (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS saved_resumes_updated_at ON public.saved_resumes;
CREATE TRIGGER saved_resumes_updated_at BEFORE UPDATE ON public.saved_resumes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- At most five saved resumes per person.
CREATE OR REPLACE FUNCTION public.saved_resumes_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(NEW.user_id::text));
  IF (SELECT count(*) FROM public.saved_resumes WHERE user_id = NEW.user_id) >= 5 THEN
    RAISE EXCEPTION 'saved resume limit reached' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS saved_resumes_limit ON public.saved_resumes;
CREATE TRIGGER saved_resumes_limit BEFORE INSERT ON public.saved_resumes
  FOR EACH ROW EXECUTE FUNCTION public.saved_resumes_limit();

-- 3. Consent record ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resume_consents (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action          TEXT        NOT NULL CHECK (action IN ('granted', 'withdrawn', 'expired')),
  consent_version TEXT        NOT NULL CHECK (char_length(consent_version) BETWEEN 1 AND 40),
  resume_id       UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_resume_consents_user ON public.resume_consents (user_id, created_at DESC);

-- A resume cannot be stored without its consent being recorded in the same transaction.
CREATE OR REPLACE FUNCTION public.saved_resumes_record_consent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.resume_consents (user_id, action, consent_version, resume_id)
  VALUES (NEW.user_id, 'granted', NEW.consent_version, NEW.id);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS saved_resumes_record_consent ON public.saved_resumes;
CREATE TRIGGER saved_resumes_record_consent AFTER INSERT ON public.saved_resumes
  FOR EACH ROW EXECUTE FUNCTION public.saved_resumes_record_consent();

-- Row level security ---------------------------------------------------------
ALTER TABLE public.saved_resumes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_consents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.saved_resumes, public.resume_consents FROM anon;
REVOKE ALL ON public.resume_consents FROM authenticated;
GRANT SELECT, INSERT ON public.resume_consents TO authenticated;

DROP POLICY IF EXISTS saved_resumes_select_own   ON public.saved_resumes;
DROP POLICY IF EXISTS saved_resumes_select_admin ON public.saved_resumes;
DROP POLICY IF EXISTS saved_resumes_insert_own   ON public.saved_resumes;
DROP POLICY IF EXISTS saved_resumes_update_own   ON public.saved_resumes;
DROP POLICY IF EXISTS saved_resumes_delete_own   ON public.saved_resumes;

CREATE POLICY saved_resumes_select_own ON public.saved_resumes FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY saved_resumes_select_admin ON public.saved_resumes FOR SELECT TO authenticated
  USING (public.is_admin());
CREATE POLICY saved_resumes_insert_own ON public.saved_resumes FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'candidate' AND u.status = 'active'));
CREATE POLICY saved_resumes_update_own ON public.saved_resumes FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY saved_resumes_delete_own ON public.saved_resumes FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS resume_consents_select_own      ON public.resume_consents;
DROP POLICY IF EXISTS resume_consents_select_admin    ON public.resume_consents;
DROP POLICY IF EXISTS resume_consents_insert_withdraw ON public.resume_consents;

CREATE POLICY resume_consents_select_own ON public.resume_consents FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY resume_consents_select_admin ON public.resume_consents FOR SELECT TO authenticated
  USING (public.is_admin());
CREATE POLICY resume_consents_insert_withdraw ON public.resume_consents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND action = 'withdrawn');

-- Withdraw consent: delete every saved copy and record it, in one transaction, as the caller (RLS applies).
CREATE OR REPLACE FUNCTION public.withdraw_resume_consent(p_version text)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE removed integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.saved_resumes WHERE user_id = auth.uid();
  GET DIAGNOSTICS removed = ROW_COUNT;
  INSERT INTO public.resume_consents (user_id, action, consent_version) VALUES (auth.uid(), 'withdrawn', p_version);
  RETURN removed;
END;
$$;
REVOKE ALL ON FUNCTION public.withdraw_resume_consent(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.withdraw_resume_consent(text) TO authenticated;

-- 4. Reporting (aggregates only) ---------------------------------------------
-- Days are India Standard Time. Location groups under five visitors are folded into "other".
CREATE OR REPLACE FUNCTION public.resume_builder_report(p_from date, p_to date, p_bucket text, p_environment text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH ev AS (
    SELECT *, (created_at AT TIME ZONE 'Asia/Kolkata') AS local_at
    FROM analytics_events
    WHERE event LIKE 'resume\_builder\_%'
      AND environment = p_environment
      AND created_at >= (p_from::timestamp AT TIME ZONE 'Asia/Kolkata')
      AND created_at <  ((p_to + 1)::timestamp AT TIME ZONE 'Asia/Kolkata')
  ),
  -- first visit of each anonymous visitor in the range: device, source and place
  visitors AS (
    SELECT DISTINCT ON (session_id) session_id, device, source, source_host, country, region
    FROM ev WHERE event = 'resume_builder_visit' ORDER BY session_id, created_at
  ),
  -- one row per resume being created, holding the latest category values
  creations AS (
    SELECT creation_id,
      bool_or(event = 'resume_builder_started') AS started,
      (array_agg(education_level ORDER BY created_at DESC) FILTER (WHERE education_level IS NOT NULL))[1] AS education,
      (array_agg(candidate_type ORDER BY created_at DESC) FILTER (WHERE candidate_type IS NOT NULL))[1] AS candidate
    FROM ev WHERE creation_id IS NOT NULL GROUP BY creation_id
  ),
  buckets AS (
    SELECT g::date AS bucket
    FROM generate_series(date_trunc(p_bucket, p_from::timestamp), date_trunc(p_bucket, p_to::timestamp),
                         ('1 ' || p_bucket)::interval) g
  ),
  trend AS (
    SELECT b.bucket,
      count(DISTINCT e.session_id)  FILTER (WHERE e.event = 'resume_builder_visit')          AS visitors,
      count(DISTINCT e.creation_id) FILTER (WHERE e.event = 'resume_builder_started')        AS started,
      count(DISTINCT e.creation_id) FILTER (WHERE e.event = 'resume_builder_completed')      AS completed,
      count(e.id)                   FILTER (WHERE e.event = 'resume_builder_pdf_downloaded') AS downloads
    FROM buckets b LEFT JOIN ev e ON date_trunc(p_bucket, e.local_at)::date = b.bucket
    GROUP BY b.bucket ORDER BY b.bucket
  ),
  designs AS (
    SELECT 'template' AS kind, template AS key, event, creation_id FROM ev WHERE template IS NOT NULL
    UNION ALL
    SELECT 'colour', colour, event, creation_id FROM ev WHERE colour IS NOT NULL
  ),
  design_counts AS (
    SELECT kind, key,
      count(DISTINCT creation_id) FILTER (WHERE event = 'resume_builder_pdf_downloaded') AS downloaded,
      count(DISTINCT creation_id) FILTER (WHERE event IN ('resume_builder_template_selected', 'resume_builder_colour_selected')) AS selected
    FROM designs GROUP BY kind, key
  ),
  places AS (
    SELECT CASE WHEN n >= 5 THEN country ELSE 'other' END AS country,
           CASE WHEN n >= 5 THEN region ELSE NULL END AS region, sum(n) AS visitors
    FROM (SELECT coalesce(country, 'unknown') AS country, region, count(*) AS n FROM visitors GROUP BY 1, 2) x
    GROUP BY 1, 2
  )
  SELECT jsonb_build_object(
    'totals', jsonb_build_object(
      'visitors',  (SELECT count(*) FROM visitors),
      'started',   (SELECT count(*) FROM creations WHERE started),
      'education', (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_education_completed'),
      'previewed', (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_preview_generated'),
      'completed', (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_completed'),
      'downloads', (SELECT count(*) FROM ev WHERE event = 'resume_builder_pdf_downloaded'),
      'convertedVisitors', (SELECT count(*) FROM visitors v WHERE EXISTS (
          SELECT 1 FROM ev e WHERE e.event = 'resume_builder_completed' AND e.session_id = v.session_id)),
      'saveAccepted', (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_save_accepted'),
      'saveDeclined', (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_save_declined'),
      'experienceAdded',   (SELECT count(*) FROM creations WHERE candidate = 'experienced'),
      'experienceSkipped', (SELECT count(*) FROM creations WHERE candidate = 'fresher'),
      'photoAdded',   (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_photo_added'),
      'photoSkipped', (SELECT count(DISTINCT creation_id) FROM ev WHERE event = 'resume_builder_photo_skipped')
    ),
    'trend',     coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.bucket) FROM trend t), '[]'),
    'templates', coalesce((SELECT jsonb_agg(jsonb_build_object('key', key, 'downloaded', downloaded, 'selected', selected)
                  ORDER BY downloaded DESC, selected DESC, key) FROM design_counts WHERE kind = 'template'), '[]'),
    'colours',   coalesce((SELECT jsonb_agg(jsonb_build_object('key', key, 'downloaded', downloaded, 'selected', selected)
                  ORDER BY downloaded DESC, selected DESC, key) FROM design_counts WHERE kind = 'colour'), '[]'),
    'education', coalesce((SELECT jsonb_agg(jsonb_build_object('key', education, 'count', n) ORDER BY n DESC, education)
                  FROM (SELECT education, count(*) AS n FROM creations WHERE education IS NOT NULL GROUP BY 1) x), '[]'),
    'candidateTypes', coalesce((SELECT jsonb_agg(jsonb_build_object('key', candidate, 'count', n) ORDER BY n DESC, candidate)
                  FROM (SELECT candidate, count(*) AS n FROM creations WHERE candidate IS NOT NULL GROUP BY 1) x), '[]'),
    'devices',   coalesce((SELECT jsonb_agg(jsonb_build_object('key', k, 'count', n) ORDER BY n DESC, k)
                  FROM (SELECT coalesce(device, 'unknown') AS k, count(*) AS n FROM visitors GROUP BY 1) x), '[]'),
    'sources',   coalesce((SELECT jsonb_agg(jsonb_build_object('key', k, 'count', n) ORDER BY n DESC, k)
                  FROM (SELECT coalesce(source, 'unknown') AS k, count(*) AS n FROM visitors GROUP BY 1) x), '[]'),
    'referrers', coalesce((SELECT jsonb_agg(jsonb_build_object('key', k, 'count', n) ORDER BY n DESC, k)
                  FROM (SELECT source_host AS k, count(*) AS n FROM visitors WHERE source_host IS NOT NULL
                        GROUP BY 1 ORDER BY n DESC, k LIMIT 10) x), '[]'),
    'places',    coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.visitors DESC, p.country, p.region) FROM places p), '[]'),
    'savedResumes', (SELECT count(*) FROM saved_resumes)
  );
$$;
REVOKE ALL ON FUNCTION public.resume_builder_report(date, date, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resume_builder_report(date, date, text, text) TO service_role;

-- 5. Retention ---------------------------------------------------------------
-- Builder events: 13 months. Saved resumes: 24 months after their last change. Other analytics rows are untouched.
CREATE OR REPLACE FUNCTION public.purge_resume_builder_data()
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE events integer; resumes integer;
BEGIN
  DELETE FROM analytics_events WHERE event LIKE 'resume\_builder\_%' AND created_at < now() - interval '13 months';
  GET DIAGNOSTICS events = ROW_COUNT;
  WITH gone AS (
    DELETE FROM saved_resumes WHERE updated_at < now() - interval '24 months' RETURNING id, user_id, consent_version
  )
  INSERT INTO resume_consents (user_id, action, consent_version, resume_id)
  SELECT user_id, 'expired', consent_version, id FROM gone;
  GET DIAGNOSTICS resumes = ROW_COUNT;
  RETURN jsonb_build_object('events', events, 'resumes', resumes);
END;
$$;
REVOKE ALL ON FUNCTION public.purge_resume_builder_data() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_resume_builder_data() TO service_role;

COMMIT;
