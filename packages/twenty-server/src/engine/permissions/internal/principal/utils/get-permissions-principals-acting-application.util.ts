/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

// undefined only means no owner rights on an application's own objects, not no access
export const getPermissionsPrincipalsActingApplication = ({
  principals: { applicationPrincipal },
}: {
  principals: Pick<
    PermissionsPrincipalsWithRolesContext,
    'applicationPrincipal'
  >;
}): { applicationId: string; roleId: string } | undefined =>
  applicationPrincipal.type === 'application' &&
  isDefined(applicationPrincipal.roleId)
    ? {
        applicationId: applicationPrincipal.applicationId,
        roleId: applicationPrincipal.roleId,
      }
    : undefined;
