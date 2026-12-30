import { defineApplicationRole } from 'twenty-sdk/define';

export default defineApplicationRole({
  universalIdentifier: '5a1e5000-0000-4000-8000-000000000001',
  label: 'Sales role',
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
