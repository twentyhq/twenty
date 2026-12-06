import { Chip } from 'twenty-ui/primitives/data-display';

import { ChatAssistantAvatar } from '@/ai-chat/components/ChatAssistantAvatar';
import { aiChatAssistantProfileSelector } from '@/ai-chat/states/selectors/aiChatAssistantProfileSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const InboxThreadAssistantSenderChip = () => {
  const aiChatAssistantProfile = useAtomStateValue(
    aiChatAssistantProfileSelector,
  );

  return (
    <Chip variant="plain" startElement={<ChatAssistantAvatar size={14} />}>
      {aiChatAssistantProfile.displayName}
    </Chip>
  );
};
