import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

type ChannelAccessRole = Pick<FlatRole, 'id' | 'canAccessAllAgentChatChannels'>;

export const isInboxChannelOpenToRoles = ({
  channel,
  roles,
  limitingRoles = [],
}: {
  channel: Pick<FlatInboxChannelWithRoleIds, 'roleIds'>;
  roles: ChannelAccessRole[];
  limitingRoles?: ChannelAccessRole[];
}): boolean => {
  const isOpenToRole = (role: ChannelAccessRole) =>
    role.canAccessAllAgentChatChannels || channel.roleIds.includes(role.id);

  return roles.some(isOpenToRole) && limitingRoles.every(isOpenToRole);
};
