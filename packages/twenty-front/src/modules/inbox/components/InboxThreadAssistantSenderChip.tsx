import { Chip } from 'twenty-ui/primitives/data-display';

import { AgentAvatar } from '@/ai-chat/components/AgentAvatar';
import { aiChatAssistantProfileSelector } from '@/ai-chat/states/selectors/aiChatAssistantProfileSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const InboxThreadAssistantSenderChip = () => {
  const aiChatAssistantProfile = useAtomStateValue(
    aiChatAssistantProfileSelector,
  );

  return (
    <Chip variant="plain" startElement={<AgentAvatar size={14} />}>
      {aiChatAssistantProfile.displayName}
    </Chip>
  );
};
