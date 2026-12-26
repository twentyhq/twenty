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
  application: Pick<PermissionApplication, 'id' | 'universalIdentifier'>;
}): ApplicationAccess => {
  const roleApplication = role.roleApplications.find(
    ({ authorizedApplicationUniversalIdentifier }) =>
      authorizedApplicationUniversalIdentifier ===
      application.universalIdentifier,
  );
  const roleAccess = {
    canAccessAllApplications: role.canAccessAllApplications,
    applicationAccessByUniversalIdentifier: isDefined(roleApplication)
      ? { [application.universalIdentifier]: roleApplication }
      : {},
  };

  return {
    canAccessApplication: isApplicationAuthorizedByRoleAccess({
      roleAccess,
      applicationUniversalIdentifier: application.universalIdentifier,
    }),
    canAccessAllPermissionFlags: resolveApplicationAccess({
      roleAccess,
      applicationUniversalIdentifier: application.universalIdentifier,
    }).canAccessAllPermissionFlags,
  };
};
