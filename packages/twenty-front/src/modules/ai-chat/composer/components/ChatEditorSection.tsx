import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useCurrentAiChatThreadAccess } from '@/ai-chat/threads/hooks/useCurrentAiChatThreadAccess';
import { StyledChatContentContainer } from '@/ai-chat/components/StyledChatContentContainer';
import { useState } from 'react';

import { styled } from '@linaria/react';
import { EditorContent } from '@tiptap/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { ChatComposerQuote } from '@/ai-chat/composer/components/ChatComposerQuote';
import { StyledChatComposerBox } from '@/chat/components/StyledChatComposerBox';
import { ChatInlineBanner } from '@/ai-chat/components/ChatInlineBanner';
import { ChatEmptyState } from '@/ai-chat/composer/components/ChatEmptyState';
import { ChatParticipantMentionBar } from '@/ai-chat/composer/components/ChatParticipantMentionBar';
import { ChatQueuedMessages } from '@/ai-chat/composer/components/ChatQueuedMessages';
import { ChatPendingAskGate } from '@/ai-chat/tool-calls/components/ChatPendingAskGate';
import { ChatWorkspaceCreditsExhaustedBanner } from '@/ai-chat/usage/components/ChatWorkspaceCreditsExhaustedBanner';
import { ChatUsageLimitReachedBanner } from '@/ai-chat/usage/components/ChatUsageLimitReachedBanner';
import { ChatUserCreditsExhaustedBanner } from '@/ai-chat/usage/components/ChatUserCreditsExhaustedBanner';
import { ChatStandaloneError } from '@/ai-chat/composer/components/ChatStandaloneError';
import { ChatComposerAttachmentPreviews } from '@/ai-chat/composer/components/ChatComposerAttachmentPreviews';
import { ChatComposerLeftActions } from '@/ai-chat/composer/components/ChatComposerLeftActions';
import { ChatDictationEffect } from '@/ai-chat/dictation/components/ChatDictationEffect';
import { ChatDictationHint } from '@/ai-chat/dictation/components/ChatDictationHint';
import { ChatComposerActionsRow } from '@/ai-chat/components/ChatComposerActionsRow';
import { ChatContextUsageButton } from '@/ai-chat/usage/components/ChatContextUsageButton';
import { AiChatComposerActionsRowContext } from '@/ai-chat/contexts/AiChatComposerActionsRowContext';
import { ChatSendMessageButton } from '@/ai-chat/composer/components/ChatSendMessageButton';
import { useSendAiChatComposerMessage } from '@/ai-chat/composer/hooks/useSendAiChatComposerMessage';
import { useAiChatEditor } from '@/ai-chat/composer/hooks/useAiChatEditor';
import { useInsertDictatedText } from '@/ai-chat/dictation/hooks/useInsertDictatedText';
import { AI_CHAT_PAGE_CONTENT_INLINE_PADDING } from '@/ai-chat/constants/AiChatPageContentInlinePadding';
import { useHasAiChatPageContentInset } from '@/ai-chat/hooks/useHasAiChatPageContentInset';
import { useIsAiChatComposerCentered } from '@/ai-chat/composer/hooks/useIsAiChatComposerCentered';
import { useHasReachedAiChatCreditsCap } from '@/ai-chat/usage/hooks/useHasReachedAiChatCreditsCap';
import { useHasReachedAiChatUsageLimit } from '@/ai-chat/usage/hooks/useHasReachedAiChatUsageLimit';
import { aiChatHasMessageFamilySelector } from '@/ai-chat/states/selectors/aiChatHasMessageFamilySelector';
import { aiModelsState } from '@/client-config/states/aiModelsState';
import { useIsMobile } from 'twenty-ui/utilities';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useCanSendAiChatMessage } from '@/ai-chat/composer/hooks/useCanSendAiChatMessage';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

const StyledInputArea = styled(StyledChatContentContainer)<{
  isMobile: boolean;
  isCentered?: boolean;
  hasPageContentInset: boolean;
}>`
  align-items: flex-end;
  background: ${themeCssVariables.background.primary};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: auto;
  padding-block: ${({ isMobile, isCentered }) => {
    if (isMobile) {
      return '0';
    }

    return isCentered
      ? themeCssVariables.spacing[3]
      : themeCssVariables.spacing[2];
  }};
  padding-inline: ${({ isCentered, hasPageContentInset }) =>
    hasPageContentInset && !isCentered
      ? AI_CHAT_PAGE_CONTENT_INLINE_PADDING
      : themeCssVariables.spacing[4]};
`;

const StyledViewOnlyRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledInputBox = styled(StyledChatComposerBox)<{ isMobile: boolean }>`
  min-height: ${({ isMobile }) =>
    isMobile ? 'auto' : themeCssVariables.spacing[20]};
`;

const StyledComposerStack = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const StyledEditorWrapper = styled.div<{ isMobile: boolean }>`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;

  .tiptap {
    background: transparent;
    border: none;
    box-shadow: none;
    color: ${themeCssVariables.font.color.primary};
    cursor: text;
    font-family: inherit;
    font-size: ${themeCssVariables.font.size.md};
    font-weight: ${themeCssVariables.font.weight.regular};
    line-height: 16px;
    max-height: ${({ isMobile }) => (isMobile ? '160px' : '320px')};
    min-height: ${({ isMobile }) =>
      isMobile ? 'auto' : themeCssVariables.spacing[6]};
    outline: none;
    overflow-y: auto;
    padding: 0;

    p {
      margin: 0;
    }

    p.is-editor-empty:first-of-type::before {
      color: ${themeCssVariables.font.color.light};
      content: attr(data-placeholder);
      float: left;
      font-weight: ${themeCssVariables.font.weight.regular};
      height: 0;
      pointer-events: none;
    }
  }
`;

const StyledMessageListPlaceholder = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
`;

const StyledComposerBottomSpacer = styled.div`
  flex-basis: 0;
  flex-grow: 0;
  flex-shrink: 0;
  transition-duration: calc(
    ${themeCssVariables.animation.duration.normal} * 1s
  );
  transition-property: flex-grow;
  transition-timing-function: ease-out;

  &.is-centered {
    flex-grow: 1;
    transition-property: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition-property: none;
  }
`;

const EditableAiChatEditorSection = () => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const isComposerCentered = useIsAiChatComposerCentered();
  const hasPageContentInset = useHasAiChatPageContentInset();
  const hasReachedAiChatCreditsCap = useHasReachedAiChatCreditsCap();
  const hasReachedAiChatUsageLimit = useHasReachedAiChatUsageLimit();
  const shouldShowUsageLimitBanner =
    !hasReachedAiChatCreditsCap && hasReachedAiChatUsageLimit;
  const aiModels = useAtomStateValue(aiModelsState);
  const hasNoEnabledModels = aiModels.length === 0;
  const canSendAiChatMessage = useCanSendAiChatMessage();
  const { threadId } = useAiChatInstanceOrThrow();
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );

  const { sendAiChatComposerMessage } = useSendAiChatComposerMessage();
  const { editor } = useAiChatEditor({ onSend: sendAiChatComposerMessage });

  const insertDictatedText = useInsertDictatedText(editor);
  const [dictationInterimText, setDictationInterimText] = useState('');

  const composer = (
    <StyledInputBox isMobile={isMobile}>
      <ChatComposerQuote />
      <ChatComposerAttachmentPreviews />
      <StyledEditorWrapper isMobile={isMobile}>
        <EditorContent editor={editor} />
      </StyledEditorWrapper>
      {!isDirectMessage && (
        <ChatDictationHint interimText={dictationInterimText} />
      )}
      <ChatComposerActionsRow
        leftActions={
          <ChatComposerLeftActions
            editor={editor}
            isDirectMessage={isDirectMessage}
          />
        }
        modelTierDropdownId="ai-chat-model-tier-dropdown"
        isModelPickerHidden={isDirectMessage}
        sendButton={
          <ChatSendMessageButton
            isDisabled={!canSendAiChatMessage}
            editor={editor}
          />
        }
      />
    </StyledInputBox>
  );
  const aiChatHasMessage = useAtomFamilySelectorValue(
    aiChatHasMessageFamilySelector,
    threadId,
  );

  return (
    <>
      {!isDirectMessage && (
        <ChatDictationEffect
          onInterimText={setDictationInterimText}
          onFinalText={insertDictatedText}
        />
      )}
      {!aiChatHasMessage && (
        <StyledMessageListPlaceholder>
          {!isComposerCentered && !isDirectMessage && <ChatEmptyState />}
          <ChatStandaloneError />
        </StyledMessageListPlaceholder>
      )}

      <StyledInputArea
        isMobile={isMobile}
        isCentered={isComposerCentered}
        hasPageContentInset={hasPageContentInset}
      >
        {isComposerCentered && <ChatEmptyState isCentered />}
        {hasNoEnabledModels && !isDirectMessage && (
          <ChatInlineBanner>{t`No AI provider is configured on this instance.`}</ChatInlineBanner>
        )}
        {hasReachedAiChatCreditsCap && !isDirectMessage && (
          <ChatWorkspaceCreditsExhaustedBanner />
        )}
        {shouldShowUsageLimitBanner && !isDirectMessage && (
          <ChatUsageLimitReachedBanner />
        )}
        {!isDirectMessage && <ChatUserCreditsExhaustedBanner />}
        {!isDirectMessage && <ChatParticipantMentionBar editor={editor} />}
        <StyledComposerStack>
          <ChatQueuedMessages />
          <ChatPendingAskGate>{composer}</ChatPendingAskGate>
        </StyledComposerStack>
      </StyledInputArea>
      <StyledComposerBottomSpacer
        className={isComposerCentered ? 'is-centered' : undefined}
      />
    </>
  );
};

export const ChatEditorSection = () => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const access = useCurrentAiChatThreadAccess();
  const hasPageContentInset = useHasAiChatPageContentInset();
  const { threadId } = useAiChatInstanceOrThrow();
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );
  const [viewOnlyInputArea, setViewOnlyInputArea] =
    useState<HTMLDivElement | null>(null);
  if (access !== 'writer') {
    return (
      <StyledInputArea
        ref={setViewOnlyInputArea}
        isMobile={isMobile}
        hasPageContentInset={hasPageContentInset}
      >
        <StyledViewOnlyRow>
          {access === 'viewer' && !isDirectMessage && (
            <AiChatComposerActionsRowContext.Provider value={viewOnlyInputArea}>
              <ChatContextUsageButton />
            </AiChatComposerActionsRowContext.Provider>
          )}
          <div role="status">
            {access === 'loading'
              ? t`Loading conversation…`
              : access === 'unavailable'
                ? t`This conversation is no longer available.`
                : t`View only — You can read this conversation.`}
          </div>
        </StyledViewOnlyRow>
        <ChatStandaloneError />
      </StyledInputArea>
    );
  }
  return <EditableAiChatEditorSection />;
};
