#!/usr/bin/env bash
# Creates the POC database once and seeds it. Refuses to touch an existing one.
set -euo pipefail
cd "$(dirname "$0")" && . ./env.sh && cd "$POC_ROOT/packages/twenty-server"
export NX_DAEMON=false
psql postgres://postgres:postgres@localhost:5432/postgres -c 'create database workspace_applications_poc'
mkdir -p "$STORAGE_LOCAL_PATH"
npx rimraf dist
npx nest build --path ./tsconfig.build.json
mkdir -p dist/assets/twenty-client-sdk
cp ../twenty-client-sdk/package.json dist/assets/twenty-client-sdk/
cp -r ../twenty-client-sdk/dist dist/assets/twenty-client-sdk/dist
yarn database:init:prod
node dist/command/command.js workspace:seed:dev
