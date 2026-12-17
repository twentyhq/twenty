#!/usr/bin/env bash
# Started and stopped by run-eval.mjs: the built server and worker (npx nx build twenty-server).
set -u
cd "${EVAL_SERVER_DIR:-$(dirname "$0")/../../../packages/twenty-server}"
NODE="${NODE:-node}"
"$NODE" dist/main & server=$!
until curl -sf -m 3 "${EVAL_SERVER:-http://localhost:3000}/healthz" >/dev/null; do
  kill -0 "$server" 2>/dev/null || exit 1
  sleep 2
done
"$NODE" dist/queue-worker/queue-worker & worker=$!
wait -n "$server" "$worker"
