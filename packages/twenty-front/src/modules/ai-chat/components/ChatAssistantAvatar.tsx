import {
  AssistantAvatar,
  type AssistantAvatarProps,
} from 'twenty-ui/components/data-display';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

type ChatAssistantAvatarProps = Pick<AssistantAvatarProps, 'size'>;

export const ChatAssistantAvatar = ({
  size = 16,
}: ChatAssistantAvatarProps) => {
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
