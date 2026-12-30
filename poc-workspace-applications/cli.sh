#!/usr/bin/env bash
# cli.sh <a|b> <project directory> <twenty arguments...>. Runs the CLI built from this branch.
key="TWENTY_KEY_$(echo "$1" | tr ab AB)"
cd "$2" && shift 2
HOME="$POC_HOME" TWENTY_API_URL="$SERVER_URL" TWENTY_API_KEY="${!key}" exec node "$POC_ROOT/packages/twenty-cli/dist/cli.cjs" "$@"
