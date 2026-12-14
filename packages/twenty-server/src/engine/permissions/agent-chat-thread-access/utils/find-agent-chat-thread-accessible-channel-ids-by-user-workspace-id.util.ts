import { isDefined } from 'twenty-shared/utils';

import { type FlatAgentChatChannelRole } from 'src/engine/metadata-modules/flat-agent-chat-channel-role/types/flat-agent-chat-channel-role.type';
import { type FlatAgentChatChannel } from 'src/engine/metadata-modules/flat-agent-chat-channel/types/flat-agent-chat-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findAgentChatThreadAccessibleChannelIdsByRoles } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-roles.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';

// TODO(@charlesBochet): read channel access from metadata sharing once available, here and in AgentChatThreadRuleSyncListener
export const findAgentChatThreadAccessibleChannelIdsByUserWorkspaceId = ({
  userWorkspaceIds,
  flatRoleMaps,
  flatRoleTargetMaps,
  flatRolePermissionFlagMaps,
  flatAgentChatChannelMaps,
  flatAgentChatChannelRoleMaps,
}: {
  userWorkspaceIds: string[];
  flatRoleMaps: FlatRoleMaps;
  flatRoleTargetMaps: FlatRoleTargetMaps;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatAgentChatChannel>;
  flatAgentChatChannelRoleMaps: FlatEntityMaps<FlatAgentChatChannelRole>;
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

  return findAgentChatThreadAccessibleChannelIdsByRoles({
    rolesByKey: new Map(
      userWorkspaceIds.map((userWorkspaceId) => [
        userWorkspaceId,
        rolesByUserWorkspaceId.get(userWorkspaceId) ?? [],
      ]),
    ),
    flatRolePermissionFlagMaps,
    flatAgentChatChannelMaps,
    flatAgentChatChannelRoleMaps,
  });
};
