/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const getPermissionsPrincipalsActingApplication = ({
  principals: { applicationPrincipal },
}: {
  principals: Pick<
    PermissionsPrincipalsWithRolesContext,
    'mainPrincipal' | 'limitingPrincipal' | 'applicationPrincipal'
  >;
}): { applicationId: string; roleId: string } | undefined =>
  applicationPrincipal.type === 'application' &&
  isDefined(applicationPrincipal.roleId)
    ? {
        applicationId: applicationPrincipal.applicationId,
        roleId: applicationPrincipal.roleId,
      }
    : undefined;
