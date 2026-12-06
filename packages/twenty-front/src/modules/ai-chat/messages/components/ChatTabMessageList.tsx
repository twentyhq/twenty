import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { MarkdownLoadingSkeleton } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';
import { StyledChatContentContainer } from '@/ai-chat/components/StyledChatContentContainer';
import { AgentErrorUnderMessageList } from '@/ai-chat/messages/components/AgentErrorUnderMessageList';
import { AgentLastMessageWithStreamingState } from '@/ai-chat/messages/components/AgentLastMessageWithStreamingState';
import { CHAT_MESSAGE_LIST_GAP } from '@/chat/constants/ChatMessageListGap';
import { ChatNonLastMessageIdsList } from '@/ai-chat/messages/components/ChatNonLastMessageIdsList';
import { AgentPendingResponseIndicator } from '@/ai-chat/messages/components/AgentPendingResponseIndicator';
import { ChatScrollToBottomButton } from '@/ai-chat/messages/components/ChatScrollToBottomButton';
import { ChatThreadStatusNotice } from '@/ai-chat/threads/components/ChatThreadStatusNotice';
import { aiChatHasMessageFamilySelector } from '@/ai-chat/states/selectors/aiChatHasMessageFamilySelector';
import { AiChatSurfaceContext } from '@/ai-chat/contexts/AiChatSurfaceContext';
import { AI_CHAT_PAGE_CONTENT_INLINE_PADDING } from '@/ai-chat/constants/AiChatPageContentInlinePadding';
import { useHasAiChatPageContentInset } from '@/ai-chat/hooks/useHasAiChatPageContentInset';
import { useIsWorkspaceSetupChat } from '@/ai-chat/hooks/useIsWorkspaceSetupChat';
import { getAiChatScrollWrapperInstanceId } from '@/ai-chat/messages/utils/getAiChatScrollWrapperInstanceId';
import { pinAiChatScrollToBottom } from '@/ai-chat/messages/utils/pinAiChatScrollToBottom';
import { useScrollWrapperHTMLElement } from '@/ui/utilities/scroll/hooks/useScrollWrapperHTMLElement';
import { scrollWrapperScrollBottomComponentState } from '@/ui/utilities/scroll/states/scrollWrapperScrollBottomComponentState';
import { getScrollBottomInPx } from '@/ui/utilities/scroll/utils/getScrollBottomInPx';
import { watchStickToBottomScroll } from '@/ui/utilities/scroll/utils/watchStickToBottomScroll';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { WorkspaceSetupChatPreamble } from '@/ai-chat/workspace-setup/components/WorkspaceSetupChatPreamble';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { ScrollWrapperComponentInstanceContext } from '@/ui/utilities/scroll/states/contexts/ScrollWrapperComponentInstanceContext';
import { styled } from '@linaria/react';
import { Suspense, useCallback, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledScrollWrapperContainer = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow-y: auto;
  position: relative;
  width: 100%;
`;

const StyledPreambleOutsideScrollContainer = styled(StyledChatContentContainer)`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  padding: ${themeCssVariables.spacing[4]};
`;

const StyledMessageListContent = styled(StyledChatContentContainer)<{
  hasPageContentInset: boolean;
}>`
  display: flex;
  flex-direction: column;
  gap: ${CHAT_MESSAGE_LIST_GAP};
  padding: ${({ hasPageContentInset }) =>
    hasPageContentInset
      ? `${themeCssVariables.spacing[4]} ${AI_CHAT_PAGE_CONTENT_INLINE_PADDING}`
      : themeCssVariables.spacing[4]};
`;

export const ChatTabMessageList = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const isWorkspaceSetupChat = useIsWorkspaceSetupChat();
  const aiChatSurface = useContext(AiChatSurfaceContext);
  const hasPageContentInset = useHasAiChatPageContentInset();
  const aiChatHasMessage = useAtomFamilySelectorValue(
    aiChatHasMessageFamilySelector,
    threadId,
  );

  const scrollWrapperInstanceId = getAiChatScrollWrapperInstanceId(
    aiChatSurface ?? AI_CHAT_SURFACE.SIDE_PANEL,
  );
  const { getScrollWrapperElement } = useScrollWrapperHTMLElement(
    scrollWrapperInstanceId,
  );
  const setScrollWrapperScrollBottom = useSetAtomComponentState(
    scrollWrapperScrollBottomComponentState,
    scrollWrapperInstanceId,
  );

  const stickMessageListToBottom = useCallback(
    (messageListContentElement: HTMLDivElement | null) => {
      const { scrollWrapperElement } = getScrollWrapperElement();

      if (
        !isDefined(messageListContentElement) ||
        !isDefined(scrollWrapperElement)
      ) {
        return;
      }

      const stopPinning = pinAiChatScrollToBottom({
        scrollWrapperElement,
        onPinningStopped: () =>
          setScrollWrapperScrollBottom(
            getScrollBottomInPx(scrollWrapperElement),
          ),
      });
      const stopSticking = watchStickToBottomScroll({
        scrollContainerElement: scrollWrapperElement,
        scrollContentElement: messageListContentElement,
      });

      return () => {
        stopPinning();
        stopSticking();
      };
    },
    [getScrollWrapperElement, setScrollWrapperScrollBottom],
  );

  if (!aiChatHasMessage) {
    if (!isWorkspaceSetupChat) {
      return null;
    }

    return (
      <StyledPreambleOutsideScrollContainer>
        <WorkspaceSetupChatPreamble />
        <AgentPendingResponseIndicator />
      </StyledPreambleOutsideScrollContainer>
    );
  }

  return (
    <ScrollWrapperComponentInstanceContext.Provider
      value={{ instanceId: scrollWrapperInstanceId }}
    >
      <Suspense
        fallback={
          <StyledScrollWrapperContainer>
            <StyledMessageListContent hasPageContentInset={hasPageContentInset}>
              <MarkdownLoadingSkeleton />
            </StyledMessageListContent>
          </StyledScrollWrapperContainer>
        }
      >
        <StyledScrollWrapperContainer>
          <ScrollWrapper componentInstanceId={scrollWrapperInstanceId}>
            <StyledMessageListContent
              key={threadId}
              ref={stickMessageListToBottom}
              hasPageContentInset={hasPageContentInset}
            >
              {isWorkspaceSetupChat && <WorkspaceSetupChatPreamble />}
              <ChatNonLastMessageIdsList />
              <AgentLastMessageWithStreamingState />
              <AgentPendingResponseIndicator />
              <AgentErrorUnderMessageList />
              <ChatThreadStatusNotice />
            </StyledMessageListContent>
          </ScrollWrapper>
          <ChatScrollToBottomButton />
        </StyledScrollWrapperContainer>
      </Suspense>
    </ScrollWrapperComponentInstanceContext.Provider>
  );
};
