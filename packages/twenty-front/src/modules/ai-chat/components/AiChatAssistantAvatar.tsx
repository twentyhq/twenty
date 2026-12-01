import {
  AssistantAvatar,
  type AssistantAvatarProps,
} from 'twenty-ui/components/data-display';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

type AiChatAssistantAvatarProps = Pick<
  AssistantAvatarProps,
  'size' | 'activity'
>;

export const AiChatAssistantAvatar = ({
  size = 16,
  activity = 'static',
}: AiChatAssistantAvatarProps) => {
  const { avatarShape, avatarColor, avatarFace, isAvatarAnimated } =
    useAiChatAssistantProfile();

  return (
    <AssistantAvatar
      shape={avatarShape}
      color={avatarColor}
      face={avatarFace}
      activity={isAvatarAnimated ? activity : 'static'}
      size={size}
    />
  );
};
