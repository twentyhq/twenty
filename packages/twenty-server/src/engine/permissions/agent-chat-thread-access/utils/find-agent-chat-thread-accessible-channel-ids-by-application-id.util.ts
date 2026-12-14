import { isDefined } from 'twenty-shared/utils';

import { type FlatAgentChatChannelRole } from 'src/engine/metadata-modules/flat-agent-chat-channel-role/types/flat-agent-chat-channel-role.type';
import { type FlatAgentChatChannel } from 'src/engine/metadata-modules/flat-agent-chat-channel/types/flat-agent-chat-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findAgentChatThreadAccessibleChannelIdsByRoles } from 'src/engine/permissions/agent-chat-thread-access/utils/find-agent-chat-thread-accessible-channel-ids-by-roles.util';

export const findAgentChatThreadAccessibleChannelIdsByApplicationId = ({
  applicationIds,
  flatRoleTargetByApplicationIdMaps,
  flatRoleMaps,
  flatRolePermissionFlagMaps,
  flatAgentChatChannelMaps,
  flatAgentChatChannelRoleMaps,
}: {
  applicationIds: string[];
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
  flatRoleMaps: FlatRoleMaps;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatAgentChatChannel>;
  flatAgentChatChannelRoleMaps: FlatEntityMaps<FlatAgentChatChannelRole>;
}): Map<string, string[]> => {
  const rolesByApplicationId = new Map<string, FlatRole[]>();

  for (const applicationId of applicationIds) {
    const roleId = flatRoleTargetByApplicationIdMaps[applicationId]?.roleId;
    const flatRole = isDefined(roleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    if (isDefined(flatRole)) {
      rolesByApplicationId.set(applicationId, [flatRole]);
    }
  }

  return findAgentChatThreadAccessibleChannelIdsByRoles({
    rolesByKey: rolesByApplicationId,
    flatRolePermissionFlagMaps,
    flatAgentChatChannelMaps,
    flatAgentChatChannelRoleMaps,
  });
};
