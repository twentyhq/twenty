#!/usr/bin/env bash
# Restores $EVAL_DB (default) from the $EVAL_TEMPLATE_DB (eval_seed_template) snapshot and flushes Redis; run-eval.mjs calls it with the app stopped.
set -euo pipefail
if [[ -n "${EVAL_SANDBOX+x}" || "${EVAL_DB:-}" == eval_run ]]; then
  echo 'Managed resets must go through the sandbox owner' >&2
  exit 2
fi
export PGPASSWORD=postgres
DB="${EVAL_DB:-default}"
TEMPLATE_DB="${EVAL_TEMPLATE_DB:-eval_seed_template}"
psql -h localhost -U postgres -d postgres -qc "select pg_terminate_backend(pid) from pg_stat_activity where datname='$DB' and pid <> pg_backend_pid()" >/dev/null
psql -h localhost -U postgres -d postgres -qc "drop database \"$DB\""
psql -h localhost -U postgres -d postgres -qc "create database \"$DB\" template \"$TEMPLATE_DB\""
redis-cli flushall >/dev/null
echo "$DB restored from $TEMPLATE_DB"
