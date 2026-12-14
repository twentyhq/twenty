#!/usr/bin/env bash
# Restores the database from the eval_seed_template snapshot and flushes Redis; run-eval.mjs calls it with the app stopped.
set -euo pipefail
export PGPASSWORD=postgres
psql -h localhost -U postgres -d postgres -qc "select pg_terminate_backend(pid) from pg_stat_activity where datname='default' and pid <> pg_backend_pid()" >/dev/null
psql -h localhost -U postgres -d postgres -qc 'drop database "default"'
psql -h localhost -U postgres -d postgres -qc 'create database "default" template eval_seed_template'
redis-cli flushall >/dev/null
echo "workspace restored from eval_seed_template"
