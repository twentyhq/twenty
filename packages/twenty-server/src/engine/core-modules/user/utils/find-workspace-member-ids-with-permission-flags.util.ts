import { type RoleAccess } from 'twenty-shared/application';
import { type PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { findUserWorkspaceIdsWithPermissionFlags } from 'src/engine/permissions/role/utils/find-user-workspace-ids-with-permission-flags.util';

export const findWorkspaceMemberIdsWithPermissionFlags = ({
  permissionFlags,
  flatWorkspaceMemberMaps,
  roleIdsByTarget,
  rolesAccess,
}: {
  permissionFlags: PermissionFlagType[];
  flatWorkspaceMemberMaps: Pick<
    FlatWorkspaceMemberMaps,
    'idByUserWorkspaceId' | 'suspendedUserWorkspaceIds'
  >;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'userWorkspaceId'>;
  rolesAccess: Record<string, RoleAccess>;
}): string[] => {
  const suspendedUserWorkspaceIds = new Set(
    flatWorkspaceMemberMaps.suspendedUserWorkspaceIds,
  );

  return [
    ...findUserWorkspaceIdsWithPermissionFlags({
      permissionFlags,
      roleIdsByTarget,
      rolesAccess,
    }),
  ]
    .filter(
      (userWorkspaceId) => !suspendedUserWorkspaceIds.has(userWorkspaceId),
    )
    .map(
      (userWorkspaceId) =>
        flatWorkspaceMemberMaps.idByUserWorkspaceId[userWorkspaceId],
    )
    .filter(isDefined);
};
