/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const getPermissionsPrincipalsLimitingRoleIds = ({
  mainPrincipal,
  limitingPrincipal,
  inheritedLimitingRoleIds = [],
  applicationPrincipal,
}: Pick<
  PermissionsPrincipalsWithRolesContext,
  | 'mainPrincipal'
  | 'limitingPrincipal'
  | 'inheritedLimitingRoleIds'
  | 'applicationPrincipal'
>): string[] => [
  ...new Set(
    [
      limitingPrincipal?.roleId,
      ...inheritedLimitingRoleIds,
      applicationPrincipal.type === 'customApplication' ||
      !isDefined(applicationPrincipal.roleId) ||
      mainPrincipal.roleIds.includes(applicationPrincipal.roleId)
        ? undefined
        : applicationPrincipal.roleId,
    ].filter(isDefined),
  ),
];
