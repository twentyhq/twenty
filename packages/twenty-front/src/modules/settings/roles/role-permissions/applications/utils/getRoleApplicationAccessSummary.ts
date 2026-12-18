import { type RoleApplicationAccess } from '@/settings/roles/role-permissions/applications/types/RoleApplicationAccess';
import { plural, t } from '@lingui/core/macro';

export const getRoleApplicationAccessSummary = ({
  access,
  grantedPermissionFlagCount,
  permissionFlagCount,
}: {
  access: RoleApplicationAccess;
  grantedPermissionFlagCount: number;
  permissionFlagCount: number;
}) => {
  if (!access.canAccessApplication) {
    return t`Off`;
  }

  if (permissionFlagCount === 0) {
    return t`On`;
  }

  if (access.canAccessAllPermissionFlags) {
    return t`All, including later ones`;
  }

  return plural(permissionFlagCount, {
    one: `${grantedPermissionFlagCount} of # permission`,
    other: `${grantedPermissionFlagCount} of # permissions`,
  });
};
