#!/usr/bin/env bash
# Started and stopped by run-eval.mjs: the built server and worker (npx nx build twenty-server).
set -u
cd "${EVAL_SERVER_DIR:-$(dirname "$0")/../../../packages/twenty-server}" || exit 1
NODE="${NODE:-node}"
"$NODE" dist/main & server=$!
until curl -sf -m 3 "${EVAL_SERVER:-http://localhost:3000}/healthz" >/dev/null; do
  kill -0 "$server" 2>/dev/null || exit 1
  sleep 2
done
"$NODE" dist/queue-worker/queue-worker & worker=$!
# The system Bash on macOS lacks wait -n.
while kill -0 "$server" 2>/dev/null && kill -0 "$worker" 2>/dev/null; do
  sleep 1
done
exit 1
