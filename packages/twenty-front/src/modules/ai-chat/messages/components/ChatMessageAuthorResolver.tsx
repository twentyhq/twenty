import { type ReactNode } from 'react';

import { AgentAuthorResolver } from '@/ai-chat/messages/components/AgentAuthorResolver';
import { type AiChatMessageAuthor } from '@/ai-chat/messages/types/AiChatMessageAuthor';

type ChatMessageAuthorResolverProps = {
  author: AiChatMessageAuthor;
  children: (author: AiChatMessageAuthor) => ReactNode;
};

export const ChatMessageAuthorResolver = ({
  author,
  children,
}: ChatMessageAuthorResolverProps) =>
  author.type === 'agent' ? (
    <AgentAuthorResolver agentId={author.agentId}>
      {children}
    </AgentAuthorResolver>
  ) : (
    <>{children(author)}</>
  );
