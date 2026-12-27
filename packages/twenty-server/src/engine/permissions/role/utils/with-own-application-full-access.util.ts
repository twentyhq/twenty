import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

// an application's role always fully authorizes that application, its flags included
export const withOwnApplicationFullAccess = ({
  roleAccess,
  applicationUniversalIdentifier,
}: {
  roleAccess: RoleAccess;
  applicationUniversalIdentifier: string | undefined;
}): RoleAccess =>
  isDefined(applicationUniversalIdentifier)
    ? {
        ...roleAccess,
        applicationAccessByUniversalIdentifier: {
          ...roleAccess.applicationAccessByUniversalIdentifier,
          [applicationUniversalIdentifier]: {
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          },
        },
      }
    : roleAccess;
