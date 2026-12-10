#!/usr/bin/env bash
# Proves a backup works: restores it into a FRESH, empty local Supabase
# database (in Docker), then checks that users, halls and profiles arrived.
# A backup that has never been restored is a guess.
#
# Usage: restore-check.sh <backup-folder>
# Run it in a folder where `supabase init` has been run.
set -euo pipefail

dir="$1"

# Start from an empty database every time.
supabase stop --no-backup >/dev/null 2>&1 || true
supabase db start

db="$(docker ps --filter "name=supabase_db_" --format '{{.Names}}' | head -n 1)"
if [ -z "$db" ]; then
  echo "::error::The local database container isn't running"
  exit 1
fi

# psql inside the database container, so its version always matches the
# pg_dump that made the backup. The password comes from the container's
# own settings, so none is written in this repository.
run_psql() {
  docker exec -i "$db" sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" exec psql -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"' \
    psql "$@"
}

# The same steps as Supabase's restore guide, in one transaction: if any
# part fails, nothing is half-restored.
{
  cat "$dir/roles.sql"
  cat "$dir/schema.sql"
  echo 'SET session_replication_role = replica;'
  cat "$dir/data.sql"
} | run_psql --single-transaction --quiet -f - > /dev/null

# Print how many rows each table got back (counts only, never the data),
# and fail if the tables that matter came back empty.
run_psql --quiet <<'SQL'
do $$
declare
  t record;
  n bigint;
begin
  for t in
    select table_schema, table_name
    from information_schema.tables
    where table_type = 'BASE TABLE'
      and (table_schema = 'public' or (table_schema = 'auth' and table_name = 'users'))
    order by 1, 2
  loop
    execute format('select count(*) from %I.%I', t.table_schema, t.table_name) into n;
    raise notice '%.%: % rows', t.table_schema, t.table_name, n;
  end loop;

  if (select count(*) from auth.users) = 0 then
    raise exception 'Restore check failed: auth.users is empty';
  end if;
  if (select count(*) from public.halls) = 0 then
    raise exception 'Restore check failed: public.halls is empty';
  end if;
  if (select count(*) from public.profiles) = 0 then
    raise exception 'Restore check failed: public.profiles is empty';
  end if;
end $$;
SQL

echo "Restore check passed."
