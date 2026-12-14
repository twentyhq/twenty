import { type FlatAgentChatChannelWithRoleIds } from 'src/engine/metadata-modules/agent-chat-channel/types/flat-agent-chat-channel-with-role-ids.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

type ChannelAccessRole = Pick<FlatRole, 'id' | 'canAccessAllAgentChatChannels'>;

export const isAgentChatChannelOpenToRoles = ({
  channel,
  roles,
  limitingRoles = [],
}: {
  channel: Pick<FlatAgentChatChannelWithRoleIds, 'roleIds'>;
  roles: ChannelAccessRole[];
  limitingRoles?: ChannelAccessRole[];
}): boolean => {
  const isOpenToRole = (role: ChannelAccessRole) =>
    role.canAccessAllAgentChatChannels || channel.roleIds.includes(role.id);

  return roles.some(isOpenToRole) && limitingRoles.every(isOpenToRole);
};
