import { Chip } from 'twenty-ui/primitives/data-display';

import { ChatAssistantAvatar } from '@/ai-chat/components/ChatAssistantAvatar';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

export const ChatAssistantMentionChip = () => {
  const { displayName } = useAiChatAssistantProfile();

  return (
    <Chip variant="soft" startElement={<ChatAssistantAvatar size={14} />}>
      {`@${displayName}`}
    </Chip>
  );
};
