import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { addRoleIdsToFlatAgentChatChannel } from 'src/engine/metadata-modules/agent-chat-channel/utils/add-role-ids-to-flat-agent-chat-channel.util';
import { isAgentChatChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-channel-open-to-roles.util';
import { type FlatAgentChatChannelRole } from 'src/engine/metadata-modules/flat-agent-chat-channel-role/types/flat-agent-chat-channel-role.type';
import { type FlatAgentChatChannel } from 'src/engine/metadata-modules/flat-agent-chat-channel/types/flat-agent-chat-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';

export const findAgentChatThreadAccessibleChannelIdsByRoles = ({
  rolesByKey,
  flatRolePermissionFlagMaps,
  flatAgentChatChannelMaps,
  flatAgentChatChannelRoleMaps,
}: {
  rolesByKey: Map<string, FlatRole[]>;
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
    [...rolesByKey].flatMap(([key, roles]) => {
      const isAiGranted = roles.some((flatRole) =>
        isPermissionFlagGrantedToFlatRole({
          flatRole,
          permissionFlag: PermissionFlagType.AI,
          flatRolePermissionFlagMaps,
        }),
      );

      if (!isAiGranted) {
        return [];
      }

      return [
        [
          key,
          channels
            .filter((channel) =>
              isAgentChatChannelOpenToRoles({ channel, roles }),
            )
            .map(({ id }) => id),
        ],
      ];
    }),
  );
};
