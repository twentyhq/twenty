import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { ChatMessage } from '@/ai-chat/messages/components/ChatMessage';
import { aiChatNonLastMessageIdsFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatNonLastMessageIdsFamilySelector';

export const ChatNonLastMessageIdsList = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const aiChatNonLastMessageIds = useAtomFamilySelectorValue(
    aiChatNonLastMessageIdsFamilySelector,
    threadId,
  );

  return aiChatNonLastMessageIds.map((messageId) => (
    <ChatMessage key={messageId} messageId={messageId} />
  ));
};
