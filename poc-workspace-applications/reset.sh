#!/usr/bin/env bash
# Back to the seeded state. Only touches the POC database, Redis db 14 and the generated projects.
set -euo pipefail
cd "$(dirname "$0")" && . ./env.sh
if lsof -nP -iTCP:"$NODE_PORT" -sTCP:LISTEN >/dev/null; then echo "Stop serve.sh first"; exit 1; fi
admin=postgres://postgres:postgres@localhost:5432/postgres
if [ -z "$(psql $admin -Atc "select 1 from pg_database where datname='workspace_applications_poc_seed'")" ]; then
  psql $admin -qc 'create database workspace_applications_poc_seed template workspace_applications_poc'
fi
psql $admin -qc 'drop database if exists workspace_applications_poc' -c 'create database workspace_applications_poc template workspace_applications_poc_seed'
redis-cli -n 14 flushdb >/dev/null
rm -rf "$PROJECTS"
cd "$POC_ROOT/packages/twenty-server"
: > "$POC_HOME/keys.sh" && chmod 600 "$POC_HOME/keys.sh"
for w in A B; do
  id="WORKSPACE_$w"
  node dist/command/command.js workspace:generate-api-key -w "${!id}" -n poc 2>/dev/null |
    grep -oE 'eyJ[A-Za-z0-9_.-]+' | sed "s/^/export TWENTY_KEY_$w=/" >> "$POC_HOME/keys.sh"
done
echo "reset done"
