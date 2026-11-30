import { isDefined } from 'twenty-shared/utils';

import { SidePanelAiChatPromptDetailsPageContent } from '@/side-panel/pages/ai-chat-prompt-details/components/SidePanelAiChatPromptDetailsPageContent';
import { sidePanelAiChatPromptDetailsComponentState } from '@/side-panel/pages/ai-chat-prompt-details/states/sidePanelAiChatPromptDetailsComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelAiChatPromptDetailsPage = () => {
  const sidePanelAiChatPromptDetails = useAtomComponentStateValue(
    sidePanelAiChatPromptDetailsComponentState,
  );

  if (!isDefined(sidePanelAiChatPromptDetails)) {
    return null;
  }

  return (
    <SidePanelAiChatPromptDetailsPageContent
      threadId={sidePanelAiChatPromptDetails.threadId}
      messageId={sidePanelAiChatPromptDetails.messageId}
    />
  );
};
