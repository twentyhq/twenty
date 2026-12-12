import { isDefined } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';

export const getBaseAccessRolePrincipals = ({
  flatWorkspaceMemberMaps,
  flatApplicationMaps,
  flatRoleTargetByApplicationIdMaps,
}: {
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
  flatApplicationMaps: Pick<FlatApplicationCacheMaps, 'byId'>;
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
}): BaseAccessRolePrincipal[] => [
  ...Object.keys(flatWorkspaceMemberMaps.idByUserWorkspaceId).map(
    (userWorkspaceId) => ({
      type: 'userWorkspace' as const,
      userWorkspaceId,
    }),
  ),
  ...Object.values(flatApplicationMaps.byId)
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
    }),
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  { type: 'apiKeys' as const },
];
