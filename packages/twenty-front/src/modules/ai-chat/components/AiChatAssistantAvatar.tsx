import {
  AssistantAvatar,
  type AssistantAvatarProps,
} from 'twenty-ui/components/assistant-avatar';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

type AiChatAssistantAvatarProps = Pick<
  AssistantAvatarProps,
  'size' | 'activity' | 'followsPointer'
>;

export const AiChatAssistantAvatar = ({
  size = 16,
  activity = 'static',
  followsPointer = false,
}: AiChatAssistantAvatarProps) => {
  const { avatarShape, avatarColor, avatarFace, isAvatarAnimated } =
    useAiChatAssistantProfile();

  return (
    <AssistantAvatar
      shape={avatarShape}
      color={avatarColor}
      face={avatarFace}
      activity={isAvatarAnimated ? activity : 'static'}
      followsPointer={isAvatarAnimated && followsPointer}
      size={size}
    />
  );
};
