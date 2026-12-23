#!/usr/bin/env bash
# Builds a THROWAWAY local Postgres from supabase/migrations and runs the resume-builder database tests.
# Needs PostgreSQL 15+ binaries. Never connects to a real database.
set -euo pipefail
cd "$(dirname "$0")/.."
BIN="${PG_BIN:-$(dirname "$(command -v initdb || echo /usr/lib/postgresql/16/bin/initdb)")}"
DIR="$(mktemp -d)"; PORT="${PG_PORT:-54329}"; chmod 755 "$DIR"
run() { if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; su postgres -c "$*"; else eval "$*"; fi; }
trap 'run "$BIN/pg_ctl -D $DIR/data stop -m immediate" >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
run "$BIN/initdb -D $DIR/data -A trust -U postgres" >/dev/null
run "$BIN/pg_ctl -D $DIR/data -o '-p $PORT -k $DIR' -l $DIR/pg.log -w start" >/dev/null
SQL=(psql -h "$DIR" -p "$PORT" -U postgres -v ON_ERROR_STOP=1)
"${SQL[@]}" -q -f supabase/tests/local_bootstrap.sql >/dev/null 2>&1
for f in supabase/migrations/*.sql; do "${SQL[@]}" -q -f "$f" >/dev/null 2>&1 || { echo "migration failed: $f"; exit 1; }; done
OUT="$("${SQL[@]}" -f supabase/tests/resume_builder_rls.test.sql 2>&1)"
echo "$OUT" | grep -E "^(PASS|FAIL|passed)|ERROR" || true
echo "$OUT" | grep -q "failed 0$"
