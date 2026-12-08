/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const getPermissionsPrincipalsMainRoleIds = ({
  mainPrincipal,
  applicationPrincipal,
}: Pick<
  PermissionsPrincipalsWithRolesContext,
  'mainPrincipal' | 'applicationPrincipal'
>): string[] => {
  switch (mainPrincipal.type) {
    case 'workspaceMember':
    case 'role':
    case 'apiKey':
      return mainPrincipal.roleIds;
    case 'agent':
    case 'webhook':
      return [mainPrincipal.roleId];
    case 'application':
      return applicationPrincipal.type === 'application' &&
        isDefined(applicationPrincipal.roleId)
        ? [applicationPrincipal.roleId]
        : [];
  }
};
