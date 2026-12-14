import { AiChatNewThreadRecipientField } from '@/ai-chat/composer/components/AiChatNewThreadRecipientField';
import { useHasAiChatNewThreadRecipientField } from '@/ai-chat/composer/hooks/useHasAiChatNewThreadRecipientField';
import { aiChatThreadReplyIsSendingFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyIsSendingFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const AiChatNewThreadRecipientBar = () => {
  const hasRecipientField = useHasAiChatNewThreadRecipientField();
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const aiChatThreadReplyIsSending = useAtomFamilyStateValue(
    aiChatThreadReplyIsSendingFamilyState,
    { threadId: newAiChatThreadId },
  );

  if (!hasRecipientField || aiChatThreadReplyIsSending) {
    return null;
  }

  return <AiChatNewThreadRecipientField />;
};
