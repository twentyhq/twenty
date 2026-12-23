import {
  type ApplicationAccess,
  isApplicationAuthorizedByRoleAccess,
  resolveApplicationAccess,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getRoleApplicationAccess = ({
  role,
  application,
}: {
  role: Pick<
    RoleWithPartialMembers,
    'roleApplications' | 'canAccessAllApplications'
  >;
  application: Pick<
    PermissionApplication,
    'id' | 'universalIdentifier' | 'kind'
  >;
}): ApplicationAccess => {
  const roleApplication = role.roleApplications.find(
    ({ authorizedApplicationId }) => authorizedApplicationId === application.id,
  );
  const roleAccess = {
    source: 'role' as const,
    canAccessAllApplications: role.canAccessAllApplications,
    applicationAccessByUniversalIdentifier: isDefined(roleApplication)
      ? { [application.universalIdentifier]: roleApplication }
      : {},
  };

  return {
    canAccessApplication: isApplicationAuthorizedByRoleAccess({
      roleAccess,
      applicationUniversalIdentifier: application.universalIdentifier,
      applicationKind: application.kind,
    }),
    canAccessAllPermissionFlags: resolveApplicationAccess({
      roleAccess,
      applicationUniversalIdentifier: application.universalIdentifier,
    }).canAccessAllPermissionFlags,
  };
};
