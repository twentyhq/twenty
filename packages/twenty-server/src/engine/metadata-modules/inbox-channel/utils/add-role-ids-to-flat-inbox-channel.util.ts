import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';

export const addRoleIdsToFlatInboxChannel = ({
  channel,
  flatAgentChatChannelRoleMaps,
}: {
  channel: FlatInboxChannel;
  flatAgentChatChannelRoleMaps: FlatEntityMaps<FlatInboxChannelRole>;
}): FlatInboxChannelWithRoleIds => ({
  ...channel,
  roleIds: findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: channel.channelRoleIds,
    flatEntityMaps: flatAgentChatChannelRoleMaps,
  }).map(({ roleId }) => roleId),
});
