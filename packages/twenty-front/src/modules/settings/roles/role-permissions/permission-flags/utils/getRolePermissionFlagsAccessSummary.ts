import { t } from '@lingui/core/macro';

export const getRolePermissionFlagsAccessSummary = ({
  hasAllAccess,
  grantedPermissionFlagCount,
  permissionFlagCount,
}: {
  hasAllAccess: boolean;
  grantedPermissionFlagCount: number;
  permissionFlagCount: number;
}) => {
  if (hasAllAccess) {
    return t`All, including later ones`;
  }

  if (grantedPermissionFlagCount === 0) {
    return t`None`;
  }

  return t`${grantedPermissionFlagCount} of ${permissionFlagCount}`;
};
