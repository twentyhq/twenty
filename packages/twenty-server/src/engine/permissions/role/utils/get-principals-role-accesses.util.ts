import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';

// principals that resolve to no role hold nothing
export const getPrincipalsRoleAccesses = ({
  principals,
  rolesAccess,
}: {
  principals: PermissionsPrincipalsWithRolesContext | undefined;
  rolesAccess: Record<string, RoleAccess>;
}): CallerRoleAccesses => {
  if (!isDefined(principals)) {
    return { type: 'roles', mainRoleAccesses: [], limitingRoleAccesses: [] };
  }

  const {
    mainPrincipal,
    limitingPrincipal,
    inheritedLimitingRoleIds = [],
    applicationPrincipal,
    runtimeLimitingRoles = [],
  } = principals;
  const findRoleAccess = (roleId: string) =>
    rolesAccess[roleId] ?? MISSING_ROLE_ACCESS;
  const actingApplication =
    applicationPrincipal.type === 'application' &&
    isDefined(applicationPrincipal.roleId) &&
    !mainPrincipal.roleIds.includes(applicationPrincipal.roleId)
      ? {
          applicationId: applicationPrincipal.applicationId,
          roleAccess: findRoleAccess(applicationPrincipal.roleId),
        }
      : undefined;

  return {
    type: 'roles',
    mainRoleAccesses: mainPrincipal.roleIds.map(findRoleAccess),
    limitingRoleAccesses: [
      ...(isDefined(limitingPrincipal)
        ? [findRoleAccess(limitingPrincipal.roleId)]
        : []),
      ...inheritedLimitingRoleIds.map(findRoleAccess),
      ...runtimeLimitingRoles.map(({ roleAccess }) => roleAccess),
    ],
    actingApplication,
    ownApplicationId:
      mainPrincipal.type === 'application'
        ? mainPrincipal.applicationId
        : undefined,
  };
};
