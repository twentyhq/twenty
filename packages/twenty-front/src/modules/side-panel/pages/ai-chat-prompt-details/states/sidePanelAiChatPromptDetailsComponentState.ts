import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const sidePanelAiChatPromptDetailsComponentState =
  createAtomComponentState<{
    threadId: string;
    messageId: string;
  } | null>({
    key: 'side-panel/ai-chat-prompt-details',
    defaultValue: null,
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
