#!/usr/bin/env bash
# Dumps a Supabase database into three SQL files, in the order Supabase's
# backup guide uses: roles, schema, then data (auth users included).
#
# Usage: dump.sh <database-url | local> <output-folder>
#   "local" dumps the local test database (used by the self-test).
# Run it in a folder where `supabase init` has been run.
set -euo pipefail

url="$1"
out="$2"
mkdir -p "$out"

target=()
if [ "$url" != "local" ]; then
  target=(--remote="$url")
fi

supabase db dump "${target[@]}" --role-only -f "$out/roles.sql"
# supabase_admin belongs to Supabase, and only a superuser may change it. The
# dump still includes its settings, and one such line makes a whole restore
# fail. Every Supabase project sets that account up itself, so leave it out.
reserved='^ALTER ROLE "supabase_admin" '
echo "Left out $(grep -c "$reserved" "$out/roles.sql" || true) supabase_admin setting(s) from roles.sql"
sed -i "/$reserved/d" "$out/roles.sql"

supabase db dump "${target[@]}" -f "$out/schema.sql"
# The two vector-storage tables are left out, as Supabase's backup guide
# says: a restore isn't allowed to write to them, and this app doesn't use
# Supabase Storage.
supabase db dump "${target[@]}" --data-only --use-copy -f "$out/data.sql" \
  -x storage.buckets_vectors -x storage.vector_indexes

# roles.sql can be empty (no custom roles); the other two never should be.
for f in schema data; do
  if [ ! -s "$out/$f.sql" ]; then
    echo "::error::$f.sql is empty: the dump failed"
    exit 1
  fi
done
ls -l "$out"
