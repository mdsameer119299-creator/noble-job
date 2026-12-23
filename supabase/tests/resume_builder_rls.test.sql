-- RLS, constraint, dedupe, report and retention tests for 20261223000001.
-- Runs on a THROWAWAY database only (see scripts/test-resume-db.sh). Everything is rolled back.
\set ON_ERROR_STOP 1
\set QUIET 1
BEGIN;

CREATE TEMP TABLE results (n serial, name text, ok boolean);
GRANT ALL ON results TO anon, authenticated, service_role;
GRANT ALL ON SEQUENCE results_n_seq TO anon, authenticated, service_role;

-- expects `sql` to fail
CREATE FUNCTION pg_temp.fails(label text, sql text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE sql; INSERT INTO results (name, ok) VALUES (label, false);
  EXCEPTION WHEN OTHERS THEN INSERT INTO results (name, ok) VALUES (label, true); END;
END $$;
-- expects `sql` (a single boolean) to be true
CREATE FUNCTION pg_temp.ok(label text, sql text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE r boolean;
BEGIN
  EXECUTE sql INTO r; INSERT INTO results (name, ok) VALUES (label, coalesce(r, false));
EXCEPTION WHEN OTHERS THEN INSERT INTO results (name, ok) VALUES (label || ' [' || SQLERRM || ']', false);
END $$;
-- rows affected by a statement
CREATE FUNCTION pg_temp.affected(sql text) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE n integer; BEGIN EXECUTE sql; GET DIAGNOSTICS n = ROW_COUNT; RETURN n; END $$;
CREATE FUNCTION pg_temp.be(role_name text, uid text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', uid, 'role', role_name)::text, true);
  EXECUTE format('SET LOCAL ROLE %I', role_name);
END $$;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
 ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid', '{"role":"candidate"}'),
 ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid', '{"role":"candidate"}'),
 ('00000000-0000-4000-8000-00000000000c', 'pending@test.invalid', '{"role":"candidate"}'),
 ('00000000-0000-4000-8000-00000000000d', 'admin@test.invalid', '{"role":"candidate"}'),
 ('00000000-0000-4000-8000-00000000000e', 'employer@test.invalid', '{"role":"employer"}');
-- account status and role are frozen for everyone but the service role and admins
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true);
UPDATE users SET status = 'active' WHERE email <> 'pending@test.invalid' AND email LIKE '%@test.invalid';
UPDATE users SET role = 'admin' WHERE email = 'admin@test.invalid';

\set A '00000000-0000-4000-8000-00000000000a'
\set B '00000000-0000-4000-8000-00000000000b'
\set save 'INSERT INTO public.saved_resumes (user_id, data, template, colour, consent_version, consented_at) VALUES'

-- anonymous visitors
SELECT pg_temp.be('anon', NULL);
SELECT pg_temp.fails('anon cannot read saved resumes', 'SELECT * FROM public.saved_resumes');
SELECT pg_temp.fails('anon cannot read consent records', 'SELECT * FROM public.resume_consents');
SELECT pg_temp.ok('anon sees no analytics rows', 'SELECT count(*) = 0 FROM public.analytics_events');
SELECT pg_temp.fails('anon cannot write analytics directly', $q$INSERT INTO public.analytics_events (event) VALUES ('x')$q$);
SELECT pg_temp.fails('anon cannot run the report', $q$SELECT public.resume_builder_report('2026-01-01','2026-01-02','day','production')$q$);
SELECT pg_temp.fails('anon cannot purge', 'SELECT public.purge_resume_builder_data()');
SELECT pg_temp.fails('anon cannot withdraw', $q$SELECT public.withdraw_resume_consent('v1')$q$);
RESET ROLE;

-- candidate A
SELECT pg_temp.be('authenticated', :'A');
SELECT pg_temp.ok('candidate saves own resume', format($q$WITH i AS (%s (%L, '{"fullName":"A"}', 'executive', 'teal', 'v1', now()) RETURNING 1) SELECT count(*) = 1 FROM i$q$, :'save', :'A'));
SELECT pg_temp.ok('saving records consent', $q$SELECT count(*) = 1 FROM public.resume_consents WHERE action = 'granted'$q$);
SELECT pg_temp.fails('cannot save for someone else', format($q$%s (%L, '{}', 'executive', NULL, 'v1', now())$q$, :'save', :'B'));
SELECT pg_temp.fails('cannot save without consent time', format($q$%s (%L, '{}', 'executive', NULL, 'v1', NULL)$q$, :'save', :'A'));
SELECT pg_temp.fails('photo is refused', format($q$%s (%L, '{"photo":"data:"}', 'executive', NULL, 'v1', now())$q$, :'save', :'A'));
SELECT pg_temp.fails('oversized resume is refused', format($q$%s (%L, jsonb_build_object('x', repeat('a', 70000)), 'executive', NULL, 'v1', now())$q$, :'save', :'A'));
SELECT pg_temp.fails('cannot forge a granted consent', format($q$INSERT INTO public.resume_consents (user_id, action, consent_version) VALUES (%L, 'granted', 'v1')$q$, :'A'));
SELECT pg_temp.fails('consent history cannot be deleted', 'DELETE FROM public.resume_consents');
SELECT pg_temp.fails('consent history cannot be edited', $q$UPDATE public.resume_consents SET action = 'withdrawn'$q$);
SELECT pg_temp.ok('candidate edits own resume', $q$SELECT pg_temp.affected('UPDATE public.saved_resumes SET title = ''edited''') = 1$q$);
SELECT pg_temp.fails('cannot hand a resume to another account', format('UPDATE public.saved_resumes SET user_id = %L', :'B'));
SELECT pg_temp.fails('candidate cannot run the report', $q$SELECT public.resume_builder_report('2026-01-01','2026-01-02','day','production')$q$);
SELECT pg_temp.ok('candidate sees no analytics rows', 'SELECT count(*) = 0 FROM public.analytics_events');
RESET ROLE;

-- candidate B cannot see or touch A's resume
SELECT pg_temp.be('authenticated', :'B');
SELECT pg_temp.ok('B cannot read A''s resume', 'SELECT count(*) = 0 FROM public.saved_resumes');
SELECT pg_temp.ok('B cannot read A''s consent', 'SELECT count(*) = 0 FROM public.resume_consents');
SELECT pg_temp.ok('B cannot edit A''s resume', $q$SELECT pg_temp.affected('UPDATE public.saved_resumes SET title = ''x''') = 0$q$);
SELECT pg_temp.ok('B cannot delete A''s resume', $q$SELECT pg_temp.affected('DELETE FROM public.saved_resumes') = 0$q$);
RESET ROLE;

SELECT pg_temp.be('authenticated', '00000000-0000-4000-8000-00000000000c');
SELECT pg_temp.fails('unverified account cannot save', format($q$%s ('00000000-0000-4000-8000-00000000000c', '{}', 'executive', NULL, 'v1', now())$q$, :'save'));
RESET ROLE;
SELECT pg_temp.be('authenticated', '00000000-0000-4000-8000-00000000000e');
SELECT pg_temp.fails('employer account cannot save', format($q$%s ('00000000-0000-4000-8000-00000000000e', '{}', 'executive', NULL, 'v1', now())$q$, :'save'));
SELECT pg_temp.ok('employer cannot read candidates'' saved resumes', 'SELECT count(*) = 0 FROM public.saved_resumes');
RESET ROLE;

SELECT pg_temp.be('authenticated', '00000000-0000-4000-8000-00000000000d');
SELECT pg_temp.ok('active admin reads consented resumes', 'SELECT count(*) = 1 FROM public.saved_resumes');
SELECT pg_temp.ok('admin cannot edit a candidate''s resume', $q$SELECT pg_temp.affected('UPDATE public.saved_resumes SET title = ''x''') = 0$q$);
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true);
UPDATE users SET status = 'suspended' WHERE email = 'admin@test.invalid';
SELECT pg_temp.be('authenticated', '00000000-0000-4000-8000-00000000000d');
SELECT pg_temp.ok('suspended admin reads nothing', 'SELECT count(*) = 0 FROM public.saved_resumes');
RESET ROLE;

-- limit and withdrawal
SELECT pg_temp.be('authenticated', :'A');
SELECT pg_temp.affected(format($q$%s (%L, '{}', 'modern', NULL, 'v1', now())$q$, :'save', :'A')) FROM generate_series(1, 4);
SELECT pg_temp.fails('sixth resume is refused', format($q$%s (%L, '{}', 'modern', NULL, 'v1', now())$q$, :'save', :'A'));
SELECT pg_temp.ok('withdrawing deletes every copy', $q$SELECT public.withdraw_resume_consent('v1') = 5$q$);
SELECT pg_temp.ok('nothing is left', 'SELECT count(*) = 0 FROM public.saved_resumes');
SELECT pg_temp.ok('withdrawal is recorded', $q$SELECT count(*) = 1 FROM public.resume_consents WHERE action = 'withdrawn'$q$);
RESET ROLE;

-- builder events (server only)
SELECT pg_temp.be('service_role', NULL);
\set ev 'INSERT INTO public.analytics_events (event, session_id, creation_id, environment, device, source, template, colour, education_level, candidate_type, country, region, dedupe_key, created_at) VALUES'
INSERT INTO public.analytics_events (event, session_id, creation_id, environment, device, source, template, colour, education_level, candidate_type, country, region, dedupe_key, created_at)
SELECT 'resume_builder_' || e, 'v' || v, ('00000000-0000-4000-9000-' || lpad(v::text, 12, '0'))::uuid, 'production',
       CASE WHEN v <= 6 THEN 'mobile' ELSE 'desktop' END, CASE WHEN v <= 4 THEN 'search' ELSE 'direct' END,
       CASE WHEN e IN ('template_selected','preview_generated','pdf_downloaded') THEN CASE WHEN v <= 2 THEN 'modern' ELSE 'executive' END END,
       CASE WHEN e IN ('colour_selected','pdf_downloaded') THEN 'teal' END,
       CASE WHEN e = 'education_completed' THEN 'graduation' END,
       CASE WHEN e = 'preview_generated' THEN CASE WHEN v = 1 THEN 'experienced' ELSE 'fresher' END END,
       'IN', CASE WHEN v <= 6 THEN 'DL' ELSE 'UP' END, e || ':' || v, timestamptz '2026-12-10 06:00+00'
FROM (VALUES (1,8,'visit'), (1,5,'started'), (1,4,'education_completed'), (1,4,'preview_generated'),
             (1,3,'template_selected'), (1,3,'pdf_downloaded'), (1,3,'completed')) s(lo, hi, e), generate_series(lo, hi) v;
-- 23:00 UTC is already the next day in India
INSERT INTO public.analytics_events (event, session_id, environment, dedupe_key, created_at)
VALUES ('resume_builder_visit', 'late', 'production', 'late', '2026-12-10 23:00+00');
INSERT INTO public.analytics_events (event, session_id, environment, dedupe_key, created_at)
VALUES ('resume_builder_visit', 'previewer', 'preview', 'prev', '2026-12-10 06:00+00');

SELECT pg_temp.fails('duplicate download is refused by the database', $q$INSERT INTO public.analytics_events (event, environment, dedupe_key) VALUES ('resume_builder_pdf_downloaded', 'production', 'pdf_downloaded:1')$q$);
SELECT pg_temp.ok('ON CONFLICT ignores a duplicate completion', $q$SELECT pg_temp.affected($i$INSERT INTO public.analytics_events (event, environment, dedupe_key) VALUES ('resume_builder_completed', 'production', 'completed:1') ON CONFLICT (dedupe_key) DO NOTHING$i$) = 0$q$);
SELECT pg_temp.fails('builder event cannot carry an account id', format($q$INSERT INTO public.analytics_events (event, environment, dedupe_key, user_id) VALUES ('resume_builder_visit', 'production', 'u1', %L)$q$, :'A'));
SELECT pg_temp.fails('builder event cannot carry free text', $q$INSERT INTO public.analytics_events (event, environment, dedupe_key, props) VALUES ('resume_builder_visit', 'production', 'u2', '{"name":"Asha"}')$q$);
SELECT pg_temp.fails('unknown template is refused', $q$INSERT INTO public.analytics_events (event, environment, dedupe_key, template) VALUES ('resume_builder_visit', 'production', 'u3', 'Asha Kumari')$q$);

CREATE TEMP TABLE r AS SELECT public.resume_builder_report('2026-12-10', '2026-12-11', 'day', 'production') AS j;
SELECT pg_temp.ok('totals', $q$SELECT j->'totals' @> '{"visitors":9,"started":5,"education":4,"previewed":4,"completed":3,"downloads":3,"convertedVisitors":3,"experienceAdded":1,"experienceSkipped":3}' FROM r$q$);
SELECT pg_temp.ok('trend is split on India days', $q$SELECT jsonb_array_length(j->'trend') = 2 AND (j->'trend'->0->>'visitors')::int = 8 AND (j->'trend'->1->>'visitors')::int = 1 FROM r$q$);
SELECT pg_temp.ok('template popularity', $q$SELECT j->'templates' = '[{"key":"modern","selected":2,"downloaded":2},{"key":"executive","selected":1,"downloaded":1}]' FROM r$q$);
SELECT pg_temp.ok('devices', $q$SELECT j->'devices' @> '[{"key":"mobile","count":6},{"key":"desktop","count":2},{"key":"unknown","count":1}]' FROM r$q$);
SELECT pg_temp.ok('small places are folded away', $q$SELECT j->'places' @> '[{"country":"IN","region":"DL","visitors":6},{"country":"other","region":null,"visitors":3}]' AND NOT j->'places' @> '[{"region":"UP"}]' FROM r$q$);
SELECT pg_temp.ok('preview data is kept apart', $q$SELECT (public.resume_builder_report('2026-12-10','2026-12-11','day','preview')->'totals'->>'visitors')::int = 1$q$);
SELECT pg_temp.ok('monthly bucket', $q$SELECT jsonb_array_length(public.resume_builder_report('2026-11-01','2026-12-11','month','production')->'trend') = 2$q$);
SELECT pg_temp.ok('weekly bucket', $q$SELECT jsonb_array_length(public.resume_builder_report('2026-12-01','2026-12-11','week','production')->'trend') = 2$q$);

-- retention
INSERT INTO public.analytics_events (event, environment, dedupe_key, created_at) VALUES ('resume_builder_visit', 'production', 'old', now() - interval '14 months');
INSERT INTO public.analytics_events (event, created_at) VALUES ('resume_upload', now() - interval '14 months');
RESET ROLE;
SELECT pg_temp.be('authenticated', :'B');
SELECT pg_temp.affected(format($q$%s (%L, '{}', 'modern', NULL, 'v1', now())$q$, :'save', :'B'));
RESET ROLE;
ALTER TABLE saved_resumes DISABLE TRIGGER saved_resumes_updated_at;
UPDATE saved_resumes SET updated_at = now() - interval '25 months';
SELECT pg_temp.be('service_role', NULL);
SELECT pg_temp.ok('purge removes only expired builder data', $q$SELECT public.purge_resume_builder_data() = '{"events":1,"resumes":1}'$q$);
SELECT pg_temp.ok('other analytics rows survive', $q$SELECT count(*) = 1 FROM public.analytics_events WHERE event = 'resume_upload'$q$);
RESET ROLE;
DELETE FROM auth.users WHERE id = :'B';
SELECT pg_temp.ok('deleting an account removes its consent records', format('SELECT count(*) = 0 FROM public.resume_consents WHERE user_id = %L', :'B'));

\pset tuples_only on
\pset format unaligned
SELECT CASE WHEN ok THEN 'PASS  ' ELSE 'FAIL  ' END || name FROM results ORDER BY n;
SELECT 'passed ' || count(*) FILTER (WHERE ok) || ', failed ' || count(*) FILTER (WHERE NOT ok) FROM results;
ROLLBACK;
