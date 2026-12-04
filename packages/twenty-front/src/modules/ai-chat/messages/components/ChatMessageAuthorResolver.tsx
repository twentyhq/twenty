import { type ReactNode } from 'react';

import { ChatAgentAuthorResolver } from '@/ai-chat/messages/components/ChatAgentAuthorResolver';
import { type AiChatMessageAuthor } from '@/ai-chat/messages/types/AiChatMessageAuthor';

type AiChatMessageAuthorResolverProps = {
  author: AiChatMessageAuthor;
  children: (author: AiChatMessageAuthor) => ReactNode;
};

export const ChatMessageAuthorResolver = ({
  author,
  children,
}: AiChatMessageAuthorResolverProps) =>
  author.type === 'agent' ? (
    <ChatAgentAuthorResolver agentId={author.agentId}>
      {children}
    </ChatAgentAuthorResolver>
  ) : (
    <>{children(author)}</>
  );
