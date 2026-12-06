import { type ReactNode } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { AiChatMessageAuthorAvatar } from '@/ai-chat/messages/components/AiChatMessageAuthorAvatar';
import { AiChatMessageAuthorResolver } from '@/ai-chat/messages/components/AiChatMessageAuthorResolver';
import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { aiChatMessageAuthorLookupSelector } from '@/ai-chat/messages/states/selectors/aiChatMessageAuthorLookupSelector';
import { getAiChatMessageAuthor } from '@/ai-chat/messages/utils/getAiChatMessageAuthor';
import { ChatMessageHeader } from '@/chat/components/ChatMessageHeader';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type AiChatMessageAuthorHeaderProps = {
  messageId: string;
  role: ExtendedUIMessage['role'];
  metadata: ExtendedUIMessage['metadata'];
  createdAt?: Date | string;
  status?: ReactNode;
  isAvatarAnimated?: boolean;
};

export const AiChatMessageAuthorHeader = ({
  messageId,
  role,
  metadata,
  createdAt,
  status,
  isAvatarAnimated,
}: AiChatMessageAuthorHeaderProps) => {
  const aiChatMessageAuthorLookup = useAtomStateValue(
    aiChatMessageAuthorLookupSelector,
  );
  const author = getAiChatMessageAuthor({
    message: { id: messageId, role, metadata },
    authorLookup: aiChatMessageAuthorLookup,
  });

  return (
    <AiChatMessageAuthorResolver author={author}>
      {(resolvedAuthor) => (
        <ChatMessageHeader
          avatar={
            <AiChatMessageAuthorAvatar
              author={resolvedAuthor}
              isAnimated={isAvatarAnimated}
            />
          }
          name={resolvedAuthor.name}
          ignoreMessageHoverOnName={
            resolvedAuthor.type === 'builtInAssistant' ||
            resolvedAuthor.type === 'agent' ||
            (resolvedAuthor.type === 'unknown' &&
              role === AGENT_MESSAGE_ROLE.ASSISTANT)
          }
          createdAt={createdAt}
          status={status}
        />
      )}
    </AiChatMessageAuthorResolver>
  );
};
