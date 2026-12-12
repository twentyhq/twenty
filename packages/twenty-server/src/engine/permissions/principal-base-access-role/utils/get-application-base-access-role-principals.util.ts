import { isDefined } from 'twenty-shared/utils';

import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type ApplicationBaseAccessRoleMaps } from 'src/engine/permissions/principal-base-access-role/types/application-base-access-role-maps.type';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';

export const getApplicationBaseAccessRolePrincipals = ({
  flatApplicationMaps,
  flatRoleTargetByApplicationIdMaps,
}: ApplicationBaseAccessRoleMaps): BaseAccessRolePrincipal[] =>
  Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .filter(
      (flatApplication) =>
        !isDefined(flatApplication.deletedAt) &&
        !isOAuthOnlyApplication(flatApplication),
    )
    .flatMap(({ id: applicationId }) => {
      const roleId = flatRoleTargetByApplicationIdMaps[applicationId]?.roleId;

      return isDefined(roleId)
        ? [{ type: 'application' as const, applicationId, roleId }]
        : [];
    });
