import { t } from '@lingui/core/macro';

import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';

export const getAiPermissionsApplicationPermissionsText = ({
  access,
  permissions,
  grantedPermissionCount,
}: Pick<
  AiPermissionsApplication,
  'access' | 'permissions' | 'grantedPermissionCount'
>): string | undefined => {
  const permissionCount = permissions.length;

  if (
    !access.canAccessApplication ||
    access.canAccessAllPermissionFlags ||
    grantedPermissionCount === permissionCount
  ) {
    return undefined;
  }

  return t`${grantedPermissionCount} of ${permissionCount} permissions`;
};
