import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { isPermissionFlagRelevantForRole } from '@/settings/roles/role-permissions/permission-flags/utils/isPermissionFlagRelevantForRole';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';

export const getRolePermissionFlags = ({
  permissionFlags,
  role,
  applicationId,
  permissionType,
}: {
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  role: Pick<
    RoleWithPartialMembers,
    'canBeAssignedToUsers' | 'canBeAssignedToAgents' | 'canBeAssignedToApiKeys'
  >;
  applicationId: string | undefined;
  permissionType?: string;
}): SettingsRolePermissionsSettingPermission[] =>
  permissionFlags.filter(
    (permissionFlag) =>
      permissionFlag.applicationId === applicationId &&
      (!isDefined(permissionType) ||
        permissionFlag.permissionType === permissionType) &&
      isPermissionFlagRelevantForRole({ permissionFlag, role }),
  );
