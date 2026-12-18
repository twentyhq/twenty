import { type ApplicationGrants } from 'src/engine/permissions/role/types/application-grants.type';
import { findApplicationPermissionInGrants } from 'src/engine/permissions/role/utils/find-application-permission-in-grants.util';
import { isApplicationAuthorizedByRoleAccess } from 'src/engine/permissions/role/utils/is-application-authorized-by-role-access.util';

export const isApplicationAuthorizedByGrants = ({
  applicationGrants,
  applicationUniversalIdentifier,
}: {
  applicationGrants: ApplicationGrants;
  applicationUniversalIdentifier: string;
}): boolean =>
  isApplicationAuthorizedByRoleAccess({
    roleAccess: {
      canAccessAllApplications: applicationGrants.canAccessAllApplications,
      findApplicationPermission: (applicationUniversalIdentifierToFind) =>
        findApplicationPermissionInGrants({
          applicationGrants,
          applicationUniversalIdentifier: applicationUniversalIdentifierToFind,
        }),
    },
    applicationUniversalIdentifier,
  });
