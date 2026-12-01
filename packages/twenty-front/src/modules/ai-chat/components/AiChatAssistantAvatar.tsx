import {
  AssistantAvatar,
  type AssistantAvatarProps,
} from 'twenty-ui/components/data-display';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

type AiChatAssistantAvatarProps = Pick<
  AssistantAvatarProps,
  'size' | 'isAnimated'
>;

export const AiChatAssistantAvatar = ({
  size = 16,
  isAnimated,
}: AiChatAssistantAvatarProps) => {
  const { avatarShape, avatarColor, avatarFace, isAvatarAnimated } =
    useAiChatAssistantProfile();

  return (
    <AssistantAvatar
      shape={avatarShape}
      color={avatarColor}
      face={avatarFace}
      isAnimated={isAnimated ?? isAvatarAnimated}
      size={size}
    />
  );
};
