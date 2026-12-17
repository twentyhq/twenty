import { isNonEmptyString } from '@sniptt/guards';

import { getCoreAgentAvatarColor } from '@/object-core/agents/utils/getCoreAgentAvatarColor';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';

export const getAiChatChannelColor = (
  channel: Pick<AiChatChannel, 'id' | 'color'>,
) =>
  isNonEmptyString(channel.color)
    ? channel.color
    : getCoreAgentAvatarColor(channel.id);
