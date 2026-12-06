import { Chip } from 'twenty-ui/primitives/data-display';

import { AgentAvatar } from '@/ai-chat/components/AgentAvatar';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';

export const AgentMentionChip = () => {
  const { displayName } = useAiChatAssistantProfile();

  return (
    <Chip variant="soft" startElement={<AgentAvatar size={14} />}>
      {`@${displayName}`}
    </Chip>
  );
};
