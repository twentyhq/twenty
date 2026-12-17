import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type ApplicationBaseAccessRoleMaps } from 'src/engine/permissions/internal/principal-base-access-role/types/application-base-access-role-maps.type';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getApplicationBaseAccessRolePrincipals } from 'src/engine/permissions/principal-base-access-role/utils/get-application-base-access-role-principals.util';

export const getBaseAccessRolePrincipals = ({
  flatWorkspaceMemberMaps,
  ...applicationRoleMaps
}: ApplicationBaseAccessRoleMaps & {
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): BaseAccessRolePrincipal[] => [
  ...Object.keys(flatWorkspaceMemberMaps.idByUserWorkspaceId).map(
    (userWorkspaceId) => ({
      type: 'userWorkspace' as const,
      userWorkspaceId,
    }),
  ),
  ...getApplicationBaseAccessRolePrincipals(applicationRoleMaps),
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  { type: 'apiKeys' as const },
];
