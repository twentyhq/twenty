#!/usr/bin/env bash
# API and worker of the POC server. Ctrl+C stops both.
cd "$(dirname "$0")" && . ./env.sh && cd "$POC_ROOT/packages/twenty-server"
trap 'kill $(jobs -p)' EXIT INT TERM
node dist/main > "$POC_HOME/server.log" 2>&1 &
node dist/queue-worker/queue-worker > "$POC_HOME/worker.log" 2>&1 &
wait
