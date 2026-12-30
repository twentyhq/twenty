#!/usr/bin/env bash
# create-project.sh <directory> <Display name> <application identifier> <role identifier>
set -euo pipefail
mkdir -p "$1/src" && cd "$1"
upper=$(echo "$2" | tr 'a-z ' 'A-Z_')
slug=$(echo "$2" | tr 'A-Z ' 'a-z-')
cp "$POC_ROOT/packages/twenty-cli/app-template/tsconfig.json" tsconfig.json
cat > package.json <<J
{ "name": "$slug", "version": "0.1.0", "license": "MIT", "packageManager": "yarn@4.18.1",
  "devDependencies": { "twenty-sdk": "2.78.0" } }
J
printf "__metadata:\n  version: 8\n  cacheKey: 10c0\n" > yarn.lock
cat > src/application-config.ts <<J
import { defineApplication } from 'twenty-sdk/define';

export default defineApplication({
  universalIdentifier: process.env.${upper}_APPLICATION_IDENTIFIER ?? '$3',
  displayName: '$2',
  description: 'Workspace application',
});
J
cat > src/default-role.ts <<J
import { defineApplicationRole } from 'twenty-sdk/define';

export default defineApplicationRole({
  universalIdentifier: '$4',
  label: '$2 role',
  description: 'Full access',
  recordsPermissions: {
    canReadAllRecords: true,
    canUpdateAllRecords: true,
    canSoftDeleteAllRecords: true,
    canDestroyAllRecords: true,
  },
  canUpdateAllSettings: true,
  canAccessAllTools: true,
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
});
J
