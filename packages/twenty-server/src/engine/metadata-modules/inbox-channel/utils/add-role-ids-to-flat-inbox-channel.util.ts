import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';

export const addRoleIdsToFlatInboxChannel = ({
  channel,
  roleIdsByInboxChannelId,
}: {
  channel: FlatInboxChannel;
  roleIdsByInboxChannelId: Map<string, string[]>;
}): FlatInboxChannelWithRoleIds => ({
  ...channel,
  roleIds: roleIdsByInboxChannelId.get(channel.id) ?? [],
});
