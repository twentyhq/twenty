import { useActionRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useActionRolePermissionFlagConfig';
import { useSettingsRolePermissionFlagConfig } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsRolePermissionFlagConfig';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';

export const useTwentyRolePermissionFlagConfig = (
  role: Pick<
    RoleWithPartialMembers,
    'canBeAssignedToUsers' | 'canBeAssignedToAgents' | 'canBeAssignedToApiKeys'
  >,
): Record<
  PermissionFlagPermissionType,
  SettingsRolePermissionsSettingPermission[]
> => {
  const assignmentCapabilities = {
    canBeAssignedToUsers: role.canBeAssignedToUsers,
    canBeAssignedToAgents: role.canBeAssignedToAgents,
    canBeAssignedToApiKeys: role.canBeAssignedToApiKeys,
  };

  return {
    settings: useSettingsRolePermissionFlagConfig({ assignmentCapabilities }),
    tool: useActionRolePermissionFlagConfig({ assignmentCapabilities }),
  };
};
