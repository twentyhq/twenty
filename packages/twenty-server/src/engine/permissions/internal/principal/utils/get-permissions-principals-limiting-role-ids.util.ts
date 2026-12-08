/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { getPermissionsPrincipalsActingApplication } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-acting-application.util';

type LimitingRolesPrincipals = Pick<
  PermissionsPrincipalsWithRolesContext,
  'mainPrincipal' | 'limitingPrincipal' | 'applicationPrincipal'
>;

export const getPermissionsPrincipalsApplicationLimitingRoleId = (
  principals: LimitingRolesPrincipals,
): string | undefined => {
  const applicationRoleId = getPermissionsPrincipalsActingApplication({
    principals,
  })?.roleId;

  return isDefined(applicationRoleId) &&
    !principals.mainPrincipal.roleIds.includes(applicationRoleId)
    ? applicationRoleId
    : undefined;
};

export const getPermissionsPrincipalsLimitingRoleIds = (
  principals: LimitingRolesPrincipals,
): string[] => [
  ...new Set(
    [
      principals.limitingPrincipal?.roleId,
      getPermissionsPrincipalsApplicationLimitingRoleId(principals),
    ].filter(isDefined),
  ),
];
