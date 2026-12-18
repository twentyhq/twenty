import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { addRoleIdsToFlatInboxChannel } from 'src/engine/metadata-modules/inbox-channel/utils/add-role-ids-to-flat-inbox-channel.util';
import { isInboxChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-channel-open-to-roles.util';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';
import { toSystemPermissionFlagReference } from 'src/engine/permissions/role/utils/to-system-permission-flag-reference.util';

export const findInboxThreadAccessibleChannelIdsByRoles = ({
  rolesByKey,
  flatRolePermissionFlagMaps,
  flatRoleApplicationMaps,
  flatAgentChatChannelMaps,
  flatAgentChatChannelRoleMaps,
}: {
  rolesByKey: Map<string, FlatRole[]>;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatRoleApplicationMaps: FlatRoleApplicationMaps;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatInboxChannel>;
  flatAgentChatChannelRoleMaps: FlatEntityMaps<FlatInboxChannelRole>;
}): Map<string, string[]> => {
  const channels = Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
    .filter(isDefined)
    .map((channel) =>
      addRoleIdsToFlatInboxChannel({
        channel,
        flatAgentChatChannelRoleMaps,
      }),
    );

  return new Map(
    [...rolesByKey].flatMap(([key, roles]) => {
      const isAiGranted = roles.some((flatRole) =>
        isPermissionFlagGrantedToFlatRole({
          flatRole,
          permissionFlag: toSystemPermissionFlagReference(
            PermissionFlagType.AI,
          ),
          flatRolePermissionFlagMaps,
          flatRoleApplicationMaps,
        }),
      );

      if (!isAiGranted) {
        return [];
      }

      return [
        [
          key,
          channels
            .filter((channel) => isInboxChannelOpenToRoles({ channel, roles }))
            .map(({ id }) => id),
        ],
      ];
    }),
  );
};
