/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { getPermissionsPrincipalsActingApplication } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-acting-application.util';
import { getPermissionsPrincipalsMainRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-main-role-ids.util';

export const getPermissionsPrincipalsRoleIds = (
  principals: Pick<
    PermissionsPrincipalsWithRolesContext,
    'mainPrincipal' | 'limitingPrincipal' | 'applicationPrincipal'
  >,
): string[] => [
  ...new Set(
    [
      principals.limitingPrincipal?.roleId,
      ...getPermissionsPrincipalsMainRoleIds(principals),
      getPermissionsPrincipalsActingApplication({ principals })?.roleId,
    ].filter(isDefined),
  ),
];
