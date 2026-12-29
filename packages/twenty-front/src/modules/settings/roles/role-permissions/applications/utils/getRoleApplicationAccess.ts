import {
  type ApplicationAccess,
  buildRoleAccessFromGrants,
  isApplicationAuthorizedByRoleAccess,
  resolveApplicationAccess,
  type RoleManifest,
} from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';

export const getRoleApplicationAccess = ({
  role,
  application: { universalIdentifier: applicationUniversalIdentifier },
}: {
  role: Pick<
    RoleManifest,
    'applicationPermissions' | 'canAccessAllApplications'
  >;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
}): ApplicationAccess => {
  const roleAccess = buildRoleAccessFromGrants({ grants: role });

  return {
    canAccessApplication: isApplicationAuthorizedByRoleAccess({
      roleAccess,
      applicationUniversalIdentifier,
    }),
    canAccessAllPermissionFlags: resolveApplicationAccess({
      roleAccess,
      applicationUniversalIdentifier,
    }).canAccessAllPermissionFlags,
  };
};
