import { type FlatAgentChatChannelWithRoleIds } from 'src/engine/metadata-modules/agent-chat-channel/types/flat-agent-chat-channel-with-role-ids.type';

export const toInboxChannelToolResult = ({
  id,
  name,
  icon,
  color,
  position,
  roleIds,
}: Pick<
  FlatAgentChatChannelWithRoleIds,
  'id' | 'name' | 'icon' | 'color' | 'position' | 'roleIds'
>) => ({
  id,
  name,
  icon,
  color,
  position,
  roleIds,
});
