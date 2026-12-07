import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';

export const getWorkspaceMemberIndividualRolePrincipals = ({
  flatWorkspaceMemberMaps,
}: {
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): WorkspaceMemberIndividualRolePrincipal[] => [
  ...Object.keys(flatWorkspaceMemberMaps.idByUserWorkspaceId).map(
    (userWorkspaceId) => ({
      type: 'userWorkspace' as const,
      userWorkspaceId,
    }),
  ),
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  { type: 'apiKeys' as const },
];
