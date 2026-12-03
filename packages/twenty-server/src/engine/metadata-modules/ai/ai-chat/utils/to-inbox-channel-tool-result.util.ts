import { type FlatAgentChatChannelWithRoleIds } from 'src/engine/metadata-modules/agent-chat-channel/types/flat-agent-chat-channel-with-role-ids.type';

export const toInboxChannelToolResult = ({
  id,
  name,
  icon,
  color,
  position,
  roleIds,
}: FlatAgentChatChannelWithRoleIds) => ({
  id,
  name,
  icon,
  color,
  position,
  roleIds,
});
