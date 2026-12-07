import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';

export const getBaseAccessRolePrincipals = ({
  flatWorkspaceMemberMaps,
}: {
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): BaseAccessRolePrincipal[] => [
  ...Object.keys(flatWorkspaceMemberMaps.idByUserWorkspaceId).map(
    (userWorkspaceId) => ({
      type: 'userWorkspace' as const,
      userWorkspaceId,
    }),
  ),
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  { type: 'apiKeys' as const },
];
