import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findInboxThreadAccessibleChannelIdsByRoles } from 'src/engine/permissions/internal/inbox-thread-access/utils/find-inbox-thread-accessible-channel-ids-by-roles.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';

// TODO(@charlesBochet): read channel access from metadata sharing once available, here and in InboxThreadRuleSyncListener
export const findInboxThreadAccessibleChannelIdsByUserWorkspaceId = ({
  userWorkspaceIds,
  flatRoleMaps,
  flatRoleTargetMaps,
  rolesAccess,
  flatAgentChatChannelMaps,
  flatRolePermissionFlagMaps,
}: {
  userWorkspaceIds: string[];
  flatRoleMaps: FlatRoleMaps;
  flatRoleTargetMaps: FlatRoleTargetMaps;
  rolesAccess: Record<string, RoleAccess>;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatInboxChannel>;
  flatRolePermissionFlagMaps: FlatEntityMaps<FlatRolePermissionFlag>;
}): Map<string, string[]> => {
  const rolesByUserWorkspaceId = new Map<string, FlatRole[]>();

  for (const flatRoleTarget of Object.values(
    flatRoleTargetMaps.byUniversalIdentifier,
  )) {
    if (!isDefined(flatRoleTarget?.userWorkspaceId)) {
      continue;
    }

    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: flatRoleTarget.roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole) || isPrincipalBaseAccessRole(flatRole)) {
      continue;
    }

    rolesByUserWorkspaceId.set(flatRoleTarget.userWorkspaceId, [
      ...(rolesByUserWorkspaceId.get(flatRoleTarget.userWorkspaceId) ?? []),
      flatRole,
    ]);
  }

  return findInboxThreadAccessibleChannelIdsByRoles({
    rolesByKey: new Map(
      userWorkspaceIds.map((userWorkspaceId) => [
        userWorkspaceId,
        rolesByUserWorkspaceId.get(userWorkspaceId) ?? [],
      ]),
    ),
    rolesAccess,
    flatAgentChatChannelMaps,
    flatRolePermissionFlagMaps,
  });
};
