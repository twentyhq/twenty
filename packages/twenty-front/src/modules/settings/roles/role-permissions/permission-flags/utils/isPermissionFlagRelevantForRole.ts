import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type RoleManifest } from 'twenty-shared/application';

// A role open to several kinds of assignees shows every flag
export const isPermissionFlagRelevantForRole = ({
  permissionFlag,
  role,
}: {
  permissionFlag: Pick<
    SettingsRolePermissionsSettingPermission,
    'isRelevantForUsers' | 'isRelevantForAgents' | 'isRelevantForApiKeys'
  >;
  role: Pick<
    RoleManifest,
    'canBeAssignedToUsers' | 'canBeAssignedToAgents' | 'canBeAssignedToApiKeys'
  >;
}): boolean => {
  const relevanceForAssignableKinds = [
    {
      canBeAssigned: role.canBeAssignedToUsers,
      isRelevant: permissionFlag.isRelevantForUsers,
    },
    {
      canBeAssigned: role.canBeAssignedToAgents,
      isRelevant: permissionFlag.isRelevantForAgents,
    },
    {
      canBeAssigned: role.canBeAssignedToApiKeys,
      isRelevant: permissionFlag.isRelevantForApiKeys,
    },
  ].filter(({ canBeAssigned }) => canBeAssigned);

  return (
    relevanceForAssignableKinds.length !== 1 ||
    relevanceForAssignableKinds[0].isRelevant
  );
};
