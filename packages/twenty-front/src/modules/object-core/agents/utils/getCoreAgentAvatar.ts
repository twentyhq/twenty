import {
  AI_CHAT_ASSISTANT_AVATAR_COLORS,
  AI_CHAT_ASSISTANT_AVATAR_SHAPES,
  AI_CHAT_ASSISTANT_AVATAR_FACES,
  type AiChatAssistantAvatarColor,
  type AiChatAssistantAvatarShape,
  type AiChatAssistantAvatarFace,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { getCoreAgentAvatarColor } from '@/object-core/agents/utils/getCoreAgentAvatarColor';

export const getCoreAgentAvatar = ({
  agentId,
  avatarColor,
  avatarShape,
  avatarFace,
}: {
  agentId?: string;
  avatarColor?: string | null;
  avatarShape?: string | null;
  avatarFace?: string | null;
}): {
  color: AiChatAssistantAvatarColor;
  shape: AiChatAssistantAvatarShape;
  face: AiChatAssistantAvatarFace;
} => ({
  color:
    AI_CHAT_ASSISTANT_AVATAR_COLORS.find((color) => color === avatarColor) ??
    (isDefined(agentId) ? getCoreAgentAvatarColor(agentId) : 'blue'),
  shape:
    AI_CHAT_ASSISTANT_AVATAR_SHAPES.find((shape) => shape === avatarShape) ??
    'circle',
  face:
    AI_CHAT_ASSISTANT_AVATAR_FACES.find((face) => face === avatarFace) ??
    'default',
});
