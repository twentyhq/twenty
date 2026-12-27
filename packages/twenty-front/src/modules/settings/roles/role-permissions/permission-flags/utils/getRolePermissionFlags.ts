import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getApplicationPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getApplicationPermissionFlags';
import { isPermissionFlagRelevantForRole } from '@/settings/roles/role-permissions/permission-flags/utils/isPermissionFlagRelevantForRole';
import { type RoleManifest } from 'twenty-shared/application';

export const getRolePermissionFlags = ({
  permissionFlags,
  role,
  applicationId,
  permissionType,
}: {
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  role: Pick<
    RoleManifest,
    'canBeAssignedToUsers' | 'canBeAssignedToAgents' | 'canBeAssignedToApiKeys'
  >;
  applicationId: string | undefined;
  permissionType?: string;
}): SettingsRolePermissionsSettingPermission[] =>
  getApplicationPermissionFlags({
    permissionFlags,
    applicationId,
    permissionType,
  }).filter((permissionFlag) =>
    isPermissionFlagRelevantForRole({ permissionFlag, role }),
  );
