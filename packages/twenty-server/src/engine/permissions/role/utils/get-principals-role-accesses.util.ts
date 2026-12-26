import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { type CallerRoleAccesses } from 'src/engine/permissions/role/types/caller-role-accesses.type';
import { withOwnApplicationFullAccess } from 'src/engine/permissions/role/utils/with-own-application-full-access.util';

// principals that resolve to no role hold nothing
export const getPrincipalsRoleAccesses = ({
  principals,
  rolesAccess,
  flatApplicationMaps,
}: {
  principals: PermissionsPrincipalsWithRolesContext | undefined;
  rolesAccess: Record<string, RoleAccess>;
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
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
  const findApplicationRoleAccess = ({
    roleId,
    applicationId,
  }: {
    roleId: string;
    applicationId: string;
  }) =>
    withOwnApplicationFullAccess({
      roleAccess: findRoleAccess(roleId),
      applicationUniversalIdentifier:
        flatApplicationMaps.byId[applicationId]?.universalIdentifier,
    });
  const actingApplicationRoleAccess =
    applicationPrincipal.type === 'application' &&
    isDefined(applicationPrincipal.roleId) &&
    !mainPrincipal.roleIds.includes(applicationPrincipal.roleId)
      ? findApplicationRoleAccess({
          roleId: applicationPrincipal.roleId,
          applicationId: applicationPrincipal.applicationId,
        })
      : undefined;

  return {
    type: 'roles',
    mainRoleAccesses: mainPrincipal.roleIds.map((roleId) =>
      mainPrincipal.type === 'application'
        ? findApplicationRoleAccess({
            roleId,
            applicationId: mainPrincipal.applicationId,
          })
        : findRoleAccess(roleId),
    ),
    limitingRoleAccesses: [
      ...(isDefined(limitingPrincipal)
        ? [findRoleAccess(limitingPrincipal.roleId)]
        : []),
      ...inheritedLimitingRoleIds.map(findRoleAccess),
      ...runtimeLimitingRoles.map(({ roleAccess }) => roleAccess),
      ...(isDefined(actingApplicationRoleAccess)
        ? [actingApplicationRoleAccess]
        : []),
    ],
  };
};
