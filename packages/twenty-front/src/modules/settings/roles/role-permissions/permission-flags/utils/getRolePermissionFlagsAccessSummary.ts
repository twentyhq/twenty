import { t } from '@lingui/core/macro';
import { type ApplicationAccess } from 'twenty-shared/application';

export const getRolePermissionFlagsAccessSummary = ({
  access,
  grantedPermissionFlagCount,
  permissionFlagCount,
}: {
  access: ApplicationAccess;
  grantedPermissionFlagCount: number;
  permissionFlagCount: number;
}) => {
  if (!access.canAccessApplication) {
    return t`Off`;
  }

  if (access.canAccessAllPermissionFlags) {
    return t`All, including later ones`;
  }

  if (permissionFlagCount === 0) {
    return t`On`;
  }

  if (grantedPermissionFlagCount === 0) {
    return t`None`;
  }

  return t`${grantedPermissionFlagCount} of ${permissionFlagCount}`;
};
