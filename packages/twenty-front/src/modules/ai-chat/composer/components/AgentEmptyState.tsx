import { MarkdownRenderer } from '@/ai-chat/message-content/components/MarkdownRenderer';
import { StyledChatContentContainer } from '@/ai-chat/components/StyledChatContentContainer';
import { styled } from '@linaria/react';

import { AgentSuggestedPrompts } from '@/ai-chat/composer/components/AgentSuggestedPrompts';
import { useShouldShowAiChatEmptyState } from '@/ai-chat/hooks/useShouldShowAiChatEmptyState';

const StyledEmptyState = styled(StyledChatContentContainer)`
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: flex-end;
`;

type AgentEmptyStateProps = {
  isCentered?: boolean;
};

export const AgentEmptyState = ({
  isCentered = false,
}: AgentEmptyStateProps) => {
  const shouldShowAiChatEmptyState = useShouldShowAiChatEmptyState();

  MarkdownRenderer.preload();

  if (!shouldShowAiChatEmptyState) {
    return null;
  }

  return (
    <StyledEmptyState>
      <AgentSuggestedPrompts isCentered={isCentered} />
    </StyledEmptyState>
  );
};
