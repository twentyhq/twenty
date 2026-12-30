#!/usr/bin/env bash
# demo.sh <step>...   Steps, in order: create edit records pull pull-custom promote plan-apply check roundtrip
cd "$(dirname "$0")" && . ./env.sh
SALES_A=5a1e5000-0000-4000-8000-00000000000a
SALES_B=5a1e5000-0000-4000-8000-00000000000b
SUPPORT_A=50990000-0000-4000-8000-00000000000a
SUPPORT_B=50990000-0000-4000-8000-00000000000b

# Names of the variables holding the identifiers of the applications Support depends on.
export TWENTY_DEPENDENCY_APPLICATIONS=${TWENTY_DEPENDENCY_APPLICATIONS-SALES_APPLICATION_IDENTIFIER}
in_a() { SALES_APPLICATION_IDENTIFIER=$SALES_A SUPPORT_APPLICATION_IDENTIFIER=$SUPPORT_A "$@"; }
# The per-environment values a CD pipeline would set for workspace B.
in_b() { SALES_APPLICATION_IDENTIFIER=$SALES_B SUPPORT_APPLICATION_IDENTIFIER=$SUPPORT_B "$@"; }

create() {
  ./create-project.sh "$PROJECTS/a/sales" Sales $SALES_A 5a1e5000-0000-4000-8000-000000000001
  ./create-project.sh "$PROJECTS/a/support" Support $SUPPORT_A 50990000-0000-4000-8000-000000000001
  for app in sales support; do in_a ./cli.sh a "$PROJECTS/a/$app" app apply --create --no-input 2>&1 | grep -E '✓|✗|Plan:|!'; done
}
edit() { node api.mjs a edit > "$POC_HOME/edit.json" && node api.mjs a default && psql "$PG_DATABASE_URL" -f ownership.sql; }
records() { node api.mjs "${WORKSPACE:-a}" records; }
pull() {
  for app in sales support; do
    in_a ./cli.sh a "$PROJECTS/a/$app" app pull --no-input 2>&1 | tail -n +3
    (cd "$PROJECTS/a/$app" && find src -type f | sort)
  done
}
# The workspace custom application: everything created without a target.
pull-custom() {
  local identifier
  identifier=$(psql "$PG_DATABASE_URL" -Atc "select a.\"universalIdentifier\" from core.workspace w join core.application a on a.id = w.\"workspaceCustomApplicationId\" where w.id = '$WORKSPACE_A'")
  rm -rf "$PROJECTS/a/custom"
  ./create-project.sh "$PROJECTS/a/custom" Custom "$identifier" unused
  rm "$PROJECTS/a/custom/src/default-role.ts"
  # The seeded workflow code steps have untyped parameters.
  sed -i.bak 's/"noImplicitAny": true/"noImplicitAny": false/' "$PROJECTS/a/custom/tsconfig.json" && rm "$PROJECTS/a/custom/tsconfig.json.bak"
  in_a ./cli.sh a "$PROJECTS/a/custom" app pull --no-input 2>&1 | tail -n +3
}
promote() {
  rm -rf "$PROJECTS/b" && mkdir -p "$PROJECTS/b"
  for app in sales support; do rsync -a --exclude .twenty --exclude dist "$PROJECTS/a/$app" "$PROJECTS/b/"; done
}
plan-apply() {
  for app in ${APPS:-sales support}; do
    echo "== $app: plan"
    in_b ./cli.sh b "$PROJECTS/b/$app" app plan --no-input 2>&1 | grep -E '✓|✗|Plan:|!|•'
    echo "== $app: apply"
    in_b ./cli.sh b "$PROJECTS/b/$app" app apply --create --no-input 2>&1 | grep -E '✓|✗|Plan:|!|•|added ·'
  done
}
check() { sed "s/20202020-1c25-4d02-bf25-6aeccf7ea419/$WORKSPACE_B/" ownership.sql | psql "$PG_DATABASE_URL"; node compare.mjs; }
roundtrip() {
  for app in sales support; do
    echo "== $app: pull from B into the source checkout"
    rm -rf "$PROJECTS/roundtrip/$app" && mkdir -p "$PROJECTS/roundtrip"
    rsync -a "$PROJECTS/a/$app" "$PROJECTS/roundtrip/"
    in_b ./cli.sh b "$PROJECTS/roundtrip/$app" app pull --no-input 2>&1 | tail -n +3
    diff -r "$PROJECTS/a/$app/src" "$PROJECTS/roundtrip/$app/src" && echo "identical to the source in A"
    echo "== $app: plan after pull"
    in_b ./cli.sh b "$PROJECTS/roundtrip/$app" app plan --no-input 2>&1 | tail -3
  done
}
[ "${BASH_SOURCE[0]}" = "$0" ] || return 0
for step in "$@"; do echo "##### $step"; "$step"; done
