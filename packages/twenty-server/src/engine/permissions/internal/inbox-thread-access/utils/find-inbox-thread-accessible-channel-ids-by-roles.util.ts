import { PermissionFlagType } from 'twenty-shared/constants';
import {
  isTwentyPermissionFlagGrantedByRoleAccess,
  type RoleAccess,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { addRoleIdsToFlatInboxChannel } from 'src/engine/metadata-modules/inbox-channel/utils/add-role-ids-to-flat-inbox-channel.util';
import { buildRoleIdsByInboxChannelId } from 'src/engine/metadata-modules/inbox-channel/utils/build-role-ids-by-inbox-channel-id.util';
import { isInboxChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-channel-open-to-roles.util';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';

export const findInboxThreadAccessibleChannelIdsByRoles = ({
  rolesByKey,
  rolesAccess,
  flatAgentChatChannelMaps,
  flatRolePermissionFlagMaps,
}: {
  rolesByKey: Map<string, FlatRole[]>;
  rolesAccess: Record<string, RoleAccess>;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatInboxChannel>;
  flatRolePermissionFlagMaps: FlatEntityMaps<FlatRolePermissionFlag>;
}): Map<string, string[]> => {
  const roleIdsByInboxChannelId = buildRoleIdsByInboxChannelId(
    flatRolePermissionFlagMaps,
  );
  const channels = Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
    .filter(isDefined)
    .map((channel) =>
      addRoleIdsToFlatInboxChannel({
        channel,
        roleIdsByInboxChannelId,
      }),
    );

  return new Map(
    [...rolesByKey].flatMap(([key, roles]) => {
      const isAiGranted = roles.some((flatRole) =>
        isTwentyPermissionFlagGrantedByRoleAccess({
          roleAccess: rolesAccess[flatRole.id] ?? MISSING_ROLE_ACCESS,
          permissionFlag: PermissionFlagType.AI,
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
