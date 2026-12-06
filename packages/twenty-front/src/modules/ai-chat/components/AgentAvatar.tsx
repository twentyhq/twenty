import {
  AssistantAvatar,
  type AssistantAvatarProps,
} from 'twenty-ui/components/data-display';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

type AgentAvatarProps = Pick<AssistantAvatarProps, 'size'>;

export const AgentAvatar = ({ size = 16 }: AgentAvatarProps) => {
  const { avatarShape, avatarColor, avatarFace, isAvatarAnimated } =
    useAiChatAssistantProfile();

  return (
    <AssistantAvatar
      shape={avatarShape}
      color={avatarColor}
      face={avatarFace}
      isAnimated={isAvatarAnimated}
      size={size}
    />
  );
};
