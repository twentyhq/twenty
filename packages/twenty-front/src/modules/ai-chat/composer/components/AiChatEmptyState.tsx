import { MarkdownRenderer } from '@/ai-chat/message-content/components/MarkdownRenderer';
import { StyledAiChatContentContainer } from '@/ai-chat/components/StyledAiChatContentContainer';
import { styled } from '@linaria/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatDraftChannelIntro } from '@/ai-chat/composer/components/AiChatDraftChannelIntro';
import { AiChatDraftIntro } from '@/ai-chat/composer/components/AiChatDraftIntro';
import { AI_CHAT_COMPOSER_INPUT_AREA_PADDING_BLOCK } from '@/ai-chat/composer/constants/AiChatComposerInputAreaPaddingBlock';
import { AI_CHAT_COMPOSER_MIN_HEIGHT } from '@/ai-chat/composer/constants/AiChatComposerMinHeight';
import { AiChatSuggestedPrompts } from '@/ai-chat/composer/components/AiChatSuggestedPrompts';
import { useAiChatDraftParticipants } from '@/ai-chat/composer/hooks/useAiChatDraftParticipants';
import { useIsWorkspaceSetupChat } from '@/ai-chat/hooks/useIsWorkspaceSetupChat';
import { useShouldShowAiChatEmptyState } from '@/ai-chat/hooks/useShouldShowAiChatEmptyState';

const StyledEmptyState = styled.div`
  bottom: 0;
  height: calc(
    60cqh - ${AI_CHAT_COMPOSER_INPUT_AREA_PADDING_BLOCK} -
      ${AI_CHAT_COMPOSER_MIN_HEIGHT}
  );
  inset-inline: 0;
  max-height: 100%;
  overflow: hidden;
  padding-inline: ${themeCssVariables.spacing[4]};
  position: absolute;
`;

const StyledIntroColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

export const AiChatEmptyState = () => {
  const shouldShowAiChatEmptyState = useShouldShowAiChatEmptyState();
  const isWorkspaceSetupChat = useIsWorkspaceSetupChat();
  const { channel, isAssistantParticipant, workspaceMembers } =
    useAiChatDraftParticipants();

  MarkdownRenderer.preload();

  if (!shouldShowAiChatEmptyState || isWorkspaceSetupChat) {
    return null;
  }

  const hasWorkspaceMembers = isNonEmptyArray(workspaceMembers);
  const hasParticipants = isAssistantParticipant || hasWorkspaceMembers;

  if (!hasParticipants && !isDefined(channel)) {
    return null;
  }

  return (
    <StyledEmptyState>
      <StyledAiChatContentContainer>
        <StyledIntroColumn>
          {hasParticipants && <AiChatDraftIntro />}
          {!hasParticipants && isDefined(channel) && (
            <AiChatDraftChannelIntro channel={channel} />
          )}
          {isAssistantParticipant && !hasWorkspaceMembers && (
            <AiChatSuggestedPrompts />
          )}
        </StyledIntroColumn>
      </StyledAiChatContentContainer>
    </StyledEmptyState>
  );
};
