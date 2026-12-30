import { defineApplicationRole } from 'twenty-sdk/define';

export default defineApplicationRole({
  universalIdentifier: '50990000-0000-4000-8000-000000000001',
  label: 'Support role',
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
