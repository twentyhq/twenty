#!/usr/bin/env bash
# Observations after demo.sh. observe.sh <step>...
cd "$(dirname "$0")" && . ./demo.sh
state() { psql "$PG_DATABASE_URL" -Atc "select 'application '||name||' '||coalesce(version,'-') from core.application where \"workspaceId\"='$WORKSPACE_B' and name in ('Sales','Support') union all select 'object '||\"nameSingular\"||' '||\"isActive\" from core.\"objectMetadata\" where \"workspaceId\"='$WORKSPACE_B' and \"nameSingular\" in ('deal','ticket') union all select 'support field '||f.name from core.\"fieldMetadata\" f join core.\"objectMetadata\" o on o.id=f.\"objectMetadataId\" where f.\"workspaceId\"='$WORKSPACE_B' and f.name in ('deal','tickets','mainTicket','mainDeals') union all select 'view '||name from core.view where \"workspaceId\"='$WORKSPACE_B' and name='Deals to support' order by 1"; }
uninstall() { in_b ./cli.sh b "$PROJECTS/b/$1" app uninstall --yes --no-input 2>&1 | tail -4; state; }
edit-in-a() {
  node api.mjs a edit-again && pull | grep -E '✓|✗|written|updated' && promote && plan-apply
}
uninstall-sales() { uninstall sales; }
uninstall-support() { uninstall support; }
reapply-sales() { APPS=sales plan-apply; state; }
reapply-support() { APPS=support plan-apply; state; }
cycle() {
  node api.mjs a cycle
  TWENTY_DEPENDENCY_APPLICATIONS=SALES_APPLICATION_IDENTIFIER,SUPPORT_APPLICATION_IDENTIFIER pull | grep -E '✓|✗|written|updated'
  promote
}
for step in "$@"; do echo "##### $step"; "$step"; done
