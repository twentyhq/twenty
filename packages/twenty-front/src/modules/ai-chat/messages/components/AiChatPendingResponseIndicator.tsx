import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatThinkingPlaceholder } from '@/ai-chat/messages/components/AiChatThinkingPlaceholder';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { aiChatIsAssistantReplyPendingFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatIsAssistantReplyPendingFamilySelector';
import { aiChatIsLastVisibleMessageFromAssistantFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatIsLastVisibleMessageFromAssistantFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const StyledPendingResponseWrapper = styled.div`
  width: 100%;
`;

export const AiChatPendingResponseIndicator = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const aiChatIsAssistantReplyPending = useAtomFamilySelectorValue(
    aiChatIsAssistantReplyPendingFamilySelector,
    threadId,
  );
  const aiChatThreadIsStreaming = useAtomFamilySelectorValue(
    aiChatThreadIsStreamingFamilySelector,
    { threadId },
  );
  const isLastVisibleMessageFromAssistant = useAtomFamilySelectorValue(
    aiChatIsLastVisibleMessageFromAssistantFamilySelector,
    threadId,
  );
  const aiChatThreadReplyError = useAtomFamilyStateValue(
    aiChatThreadReplyErrorFamilyState,
    {
      threadId,
    },
  );

  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  const shouldRender =
    aiChatIsAssistantReplyPending &&
    !aiChatThreadIsStreaming &&
    !isDefined(aiChatThreadReplyError);

  if (!shouldRender) {
    return null;
  }

  return (
    <StyledPendingResponseWrapper role="status">
      <AiChatThinkingPlaceholder
        hasPendingAuthorHeader={
          isAiChatInboxEnabled && !isLastVisibleMessageFromAssistant
        }
        isPlain={isAiChatInboxEnabled && isLastVisibleMessageFromAssistant}
      />
    </StyledPendingResponseWrapper>
  );
};
