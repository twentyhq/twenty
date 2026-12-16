import { type ReactNode } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { type AssistantAvatarActivity } from 'twenty-ui/components/assistant-avatar';

import { AiChatMessageAuthorAvatar } from '@/ai-chat/messages/components/AiChatMessageAuthorAvatar';
import { AiChatMessageAuthorResolver } from '@/ai-chat/messages/components/AiChatMessageAuthorResolver';
import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';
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
  avatarActivity?: AssistantAvatarActivity;
};

export const AiChatMessageAuthorHeader = ({
  messageId,
  role,
  metadata,
  createdAt,
  status,
  avatarActivity,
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
              activity={avatarActivity}
            />
          }
          name={resolvedAuthor.name}
          shouldIgnoreMessageHoverOnName={
            resolvedAuthor.type === 'builtInAssistant' ||
            resolvedAuthor.type === 'agent' ||
            (resolvedAuthor.type === 'unknown' &&
              role === INBOX_MESSAGE_ROLE.ASSISTANT)
          }
          createdAt={createdAt}
          status={status}
        />
      )}
    </AiChatMessageAuthorResolver>
  );
};
