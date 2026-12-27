import { type RoleManifest } from 'twenty-shared/application';

export const buildCoreAgentNewRole = ({
  roleId,
  label,
  description,
}: {
  roleId: string;
  label: string;
  description: string;
}): RoleManifest => ({
  universalIdentifier: roleId,
  label,
  description,
  icon: 'IconLock',
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllApplications: false,
  canAccessAllInboxChannels: false,
  canBeAssignedToUsers: false,
  canBeAssignedToAgents: true,
  canBeAssignedToApiKeys: false,
  recordsPermissions: {
    canReadAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    objects: [],
  },
});
