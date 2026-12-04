import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { ChatMessageAuthorAvatar } from '@/ai-chat/messages/components/ChatMessageAuthorAvatar';
import { ChatMessageAuthorResolver } from '@/ai-chat/messages/components/ChatMessageAuthorResolver';
import { aiChatMessageAuthorLookupSelector } from '@/ai-chat/messages/states/selectors/aiChatMessageAuthorLookupSelector';
import { getAiChatMessageAuthor } from '@/ai-chat/messages/utils/getAiChatMessageAuthor';
import { ChatMessageHeader } from '@/chat/components/ChatMessageHeader';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type AiChatMessageAuthorHeaderProps = {
  messageId: string;
  role: ExtendedUIMessage['role'];
  metadata: ExtendedUIMessage['metadata'];
  createdAt?: Date | string;
};

export const ChatMessageAuthorHeader = ({
  messageId,
  role,
  metadata,
  createdAt,
}: AiChatMessageAuthorHeaderProps) => {
  const aiChatMessageAuthorLookup = useAtomStateValue(
    aiChatMessageAuthorLookupSelector,
  );
  const author = getAiChatMessageAuthor({
    message: { id: messageId, role, metadata },
    authorLookup: aiChatMessageAuthorLookup,
  });

  return (
    <ChatMessageAuthorResolver author={author}>
      {(resolvedAuthor) => (
        <ChatMessageHeader
          avatar={<ChatMessageAuthorAvatar author={resolvedAuthor} />}
          name={resolvedAuthor.name}
          createdAt={createdAt}
        />
      )}
    </ChatMessageAuthorResolver>
  );
};
