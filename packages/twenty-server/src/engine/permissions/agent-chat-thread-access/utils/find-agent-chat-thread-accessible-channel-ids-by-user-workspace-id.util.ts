import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { addRoleIdsToFlatAgentChatChannel } from 'src/engine/metadata-modules/agent-chat-channel/utils/add-role-ids-to-flat-agent-chat-channel.util';
import { isAgentChatChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-channel-open-to-roles.util';
import { type FlatAgentChatChannelRole } from 'src/engine/metadata-modules/flat-agent-chat-channel-role/types/flat-agent-chat-channel-role.type';
import { type FlatAgentChatChannel } from 'src/engine/metadata-modules/flat-agent-chat-channel/types/flat-agent-chat-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { isPermissionFlagGrantedToFlatRole } from 'src/engine/metadata-modules/flat-role/utils/is-permission-flag-granted-to-flat-role.util';
import { isWorkspaceMemberIndividualRole } from 'src/engine/permissions/workspace-member-individual-role/utils/is-workspace-member-individual-role.util';

// TODO(@charlesBochet): read channel access from metadata sharing once available, here and in AgentChatThreadAccessSyncListener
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

    if (!isDefined(flatRole) || isWorkspaceMemberIndividualRole(flatRole)) {
      continue;
    }

    rolesByUserWorkspaceId.set(flatRoleTarget.userWorkspaceId, [
      ...(rolesByUserWorkspaceId.get(flatRoleTarget.userWorkspaceId) ?? []),
      flatRole,
    ]);
  }

  const channels = Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
    .filter(isDefined)
    .map((channel) =>
      addRoleIdsToFlatAgentChatChannel({
        channel,
        flatAgentChatChannelRoleMaps,
      }),
    );

  return new Map(
    userWorkspaceIds.flatMap((userWorkspaceId) => {
      const roles = rolesByUserWorkspaceId.get(userWorkspaceId) ?? [];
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
          userWorkspaceId,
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
