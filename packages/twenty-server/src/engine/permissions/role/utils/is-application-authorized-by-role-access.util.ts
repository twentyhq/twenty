import { isDefined } from 'twenty-shared/utils';

import { type RoleAccess } from 'src/engine/permissions/role/types/role-access.type';

// an application's own entry overrides the role-wide default, as object permissions do
export const isApplicationAuthorizedByRoleAccess = ({
  roleAccess,
  applicationUniversalIdentifier,
}: {
  roleAccess: Pick<
    RoleAccess,
    'canAccessAllApplications' | 'findApplicationPermission'
  >;
  applicationUniversalIdentifier: string;
}): boolean => {
  const applicationPermission = roleAccess.findApplicationPermission(
    applicationUniversalIdentifier,
  );

  return isDefined(applicationPermission)
    ? applicationPermission.canAccessApplication
    : roleAccess.canAccessAllApplications;
};
