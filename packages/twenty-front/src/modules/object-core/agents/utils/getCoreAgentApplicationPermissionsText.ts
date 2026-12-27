import { t } from '@lingui/core/macro';

import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';

// Undefined when no permission holds the agent back
export const getCoreAgentApplicationPermissionsText = ({
  access,
  permissions,
  grantedPermissionCount,
}: Pick<
  CoreAgentApplication,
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
