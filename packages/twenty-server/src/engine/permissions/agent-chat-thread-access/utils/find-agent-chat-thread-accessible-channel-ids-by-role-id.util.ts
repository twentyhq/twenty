import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { addRoleIdsToFlatAgentChatChannel } from 'src/engine/metadata-modules/agent-chat-channel/utils/add-role-ids-to-flat-agent-chat-channel.util';
import { isAgentChatChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-channel-open-to-roles.util';
import { type FlatAgentChatChannelRole } from 'src/engine/metadata-modules/flat-agent-chat-channel-role/types/flat-agent-chat-channel-role.type';
import { type FlatAgentChatChannel } from 'src/engine/metadata-modules/flat-agent-chat-channel/types/flat-agent-chat-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';

export const findAgentChatThreadAccessibleChannelIdsByRoleId = ({
  roleIds,
  flatRoleMaps,
  flatRolePermissionFlagMaps,
  flatAgentChatChannelMaps,
  flatAgentChatChannelRoleMaps,
}: {
  roleIds: string[];
  flatRoleMaps: FlatRoleMaps;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatAgentChatChannel>;
  flatAgentChatChannelRoleMaps: FlatEntityMaps<FlatAgentChatChannelRole>;
}): Map<string, string[]> => {
  const channels = Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
    .filter(isDefined)
    .map((channel) =>
      addRoleIdsToFlatAgentChatChannel({
        channel,
        flatAgentChatChannelRoleMaps,
      }),
    );

  return new Map(
    [...new Set(roleIds)].flatMap((roleId) => {
      const flatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: roleId,
        flatEntityMaps: flatRoleMaps,
      });

      if (
        !isDefined(flatRole) ||
        !isPermissionFlagGrantedToFlatRole({
          flatRole,
          permissionFlag: PermissionFlagType.AI,
          flatRolePermissionFlagMaps,
        })
      ) {
        return [];
      }

      return [
        [
          roleId,
          channels
            .filter((channel) =>
              isAgentChatChannelOpenToRoles({ channel, roles: [flatRole] }),
            )
            .map(({ id }) => id),
        ],
      ];
    }),
  );
};
