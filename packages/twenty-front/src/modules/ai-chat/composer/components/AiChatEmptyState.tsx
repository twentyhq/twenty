import { MarkdownRenderer } from '@/ai-chat/message-content/components/MarkdownRenderer';
import { StyledAiChatContentContainer } from '@/ai-chat/components/StyledAiChatContentContainer';
import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatDraftIntro } from '@/ai-chat/composer/components/AiChatDraftIntro';
import { AiChatSuggestedPrompts } from '@/ai-chat/composer/components/AiChatSuggestedPrompts';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useIsWorkspaceSetupChat } from '@/ai-chat/hooks/useIsWorkspaceSetupChat';
import { useShouldShowAiChatEmptyState } from '@/ai-chat/hooks/useShouldShowAiChatEmptyState';

const StyledEmptyState = styled(StyledAiChatContentContainer)`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  inset-inline: 0;
  padding-inline: ${themeCssVariables.spacing[4]};
  position: absolute;
  top: 40%;
`;

export const AiChatEmptyState = () => {
  const shouldShowAiChatEmptyState = useShouldShowAiChatEmptyState();
  const isWorkspaceSetupChat = useIsWorkspaceSetupChat();
  const { isAssistantParticipant, hasChannel, workspaceMembers } =
    useAiChatDraftParticipants();

  MarkdownRenderer.preload();

  const hasWorkspaceMembers = isNonEmptyArray(workspaceMembers);

  if (
    !shouldShowAiChatEmptyState ||
    isWorkspaceSetupChat ||
    hasChannel ||
    (!isAssistantParticipant && !hasWorkspaceMembers)
  ) {
    return null;
  }

  return (
    <StyledEmptyState>
      <AiChatDraftIntro />
      {isAssistantParticipant && !hasWorkspaceMembers && (
        <AiChatSuggestedPrompts />
      )}
    </StyledEmptyState>
  );
};
