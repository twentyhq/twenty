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
  const { avatarShape, avatarColor, avatarFace } = useAiChatAssistantProfile();

  return (
    <AssistantAvatar
      shape={avatarShape}
      color={avatarColor}
      face={avatarFace}
      activity={activity}
      followsPointer={followsPointer}
      size={size}
    />
  );
};
