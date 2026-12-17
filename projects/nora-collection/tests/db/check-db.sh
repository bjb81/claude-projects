#!/usr/bin/env bash
# Checks supabase/setup.sql and supabase/import-suzy-have.sql against a throwaway local
# Postgres, with a small stand-in for Supabase's auth schema. Not part of npm test,
# because GitHub's test runner has no database server running. Needs Postgres 15+.
# Run from the project folder: bash tests/db/check-db.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)
[ -x "$BIN/initdb" ] || { echo "Postgres not installed; skipping."; exit 0; }
DIR=$(mktemp -d); chmod 777 "$DIR"
RUN=(); [ "$(id -u)" = 0 ] && RUN=(runuser -u postgres --)
"${RUN[@]}" "$BIN/initdb" -D "$DIR/data" -A trust -U postgres >/dev/null
"${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/data" -o "-k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
trap '"${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/data" -m fast stop >/dev/null; rm -rf "$DIR"' EXIT
psql() { "${RUN[@]}" "$BIN/psql" -h "$DIR" -U postgres -d postgres -v ON_ERROR_STOP=1 -qAt "$@"; }

# Stand-in for the parts of Supabase that setup.sql uses.
psql <<'SQL'
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
SQL
psql -f supabase/setup.sql 2>/dev/null
psql -f supabase/setup.sql 2>/dev/null   # must be safe to run twice
psql <<'SQL'
grant select, insert, update, delete on all tables in schema public to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'Brad@Example.com'),
                              ('00000000-0000-0000-0000-00000000000b', 'suzy@example.com');
insert into public.collection values ('00000000-0000-0000-0000-00000000000b', 'A14', 'want', now());
SQL
sed "s/PUT-HER-EMAIL-HERE/Suzy@Example.com /" supabase/import-suzy-have.sql > "$DIR/import.sql"
expected=$(grep -c "^  ('" supabase/import-suzy-have.sql)
psql -f "$DIR/import.sql" >/dev/null
psql -f "$DIR/import.sql" >/dev/null   # second run changes nothing

check() { local got; got=$(psql -c "$2"); [ "$got" = "$3" ] && echo "ok   $1" || { echo "FAIL $1: got '$got', want '$3'"; exit 1; }; }
SUZY="set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';"
BRAD="set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';"
check "profiles made for both accounts, emails lower case" "select string_agg(email, ',' order by email) from public.profiles" "brad@example.com,suzy@example.com"
check "import adds one Have mark per matched item (A14 already marked)" "select count(*) from public.collection where status = 'have'" "$((expected - 1))"
check "import leaves an existing mark alone" "select status from public.collection where item_id = 'A14'" "want"
check "Suzy sees only her own marks" "$SUZY select count(*) from public.collection" "$expected"
check "Brad sees none of Suzy's marks directly" "$BRAD select count(*) from public.collection" "0"
check "Brad can read Suzy's lists by email" "$BRAD select (lists_for_email(' SUZY@example.com ')->>'found') || ':' || jsonb_array_length(lists_for_email('suzy@example.com')->'items')" "true:$expected"
check "Signed out callers cannot use the lookup" "set role anon; select has_function_privilege('anon', 'public.lists_for_email(text)', 'execute')" "f"
if psql -c "$BRAD insert into public.collection values ('00000000-0000-0000-0000-00000000000b','A01','have',now())" 2>"$DIR/err"; then
  echo "FAIL Brad was able to add a mark for Suzy"; exit 1
fi
grep -q "row-level security" "$DIR/err" && echo "ok   Brad cannot add a mark for Suzy (blocked by row level security)" || { cat "$DIR/err"; exit 1; }
# Cindy's list loaded before she has an account, then she signs up.
sed "s/PUT-HER-EMAIL-HERE/ Cindy@Example.com/g" supabase/import-cindy-have.sql > "$DIR/cindy.sql"
sed "s/PUT-HER-EMAIL-HERE/cindy@example.com/g" supabase/import-cindy-want.sql > "$DIR/cindy-want.sql"
cindy=$(grep -c "^  ('" supabase/import-cindy-have.sql)
wants=$(grep -c "^  ('" supabase/import-cindy-want.sql)
psql -f "$DIR/cindy.sql" >/dev/null
psql -f "$DIR/cindy.sql" >/dev/null   # second run changes nothing
psql -f "$DIR/cindy-want.sql" >/dev/null
check "Cindy's marks wait under her email before she signs up" "select count(*) from public.pending_marks where email = 'cindy@example.com'" "$((cindy + wants))"
check "Brad cannot read waiting marks" "$BRAD select count(*) from public.pending_marks" "0"
check "Signed out callers cannot read waiting marks" "set role anon; select has_table_privilege('anon', 'public.pending_marks', 'select')" "f"
check "Friend lookup finds no account for Cindy yet" "$BRAD select lists_for_email('cindy@example.com')->>'found'" "false"
psql -c "insert into auth.users values ('00000000-0000-0000-0000-00000000000c', 'CINDY@example.com')"
CINDY="set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';"
check "Signing up moves her Haves into her account" "$CINDY select count(*) from public.collection where status = 'have'" "$cindy"
check "Signing up moves her Wants into her account" "$CINDY select count(*) from public.collection where status = 'want'" "$wants"
check "Nothing is left waiting after sign up" "select count(*) from public.pending_marks" "0"
check "Suzy's marks are unchanged" "$SUZY select count(*) from public.collection" "$expected"
psql -f "$DIR/cindy.sql" >/dev/null   # running it again after sign up adds nothing new
check "Running the load after sign up keeps one mark per item" "$CINDY select count(*) from public.collection" "$((cindy + wants))"
echo "Database checks passed."
