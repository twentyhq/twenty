import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useCurrentAiChatThreadAccess } from '@/ai-chat/threads/hooks/useCurrentAiChatThreadAccess';
import { StyledAiChatContentContainer } from '@/ai-chat/components/StyledAiChatContentContainer';
import { useState } from 'react';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { styled } from '@linaria/react';
import { EditorContent } from '@tiptap/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { AiChatComposerQuote } from '@/ai-chat/composer/components/AiChatComposerQuote';
import { AI_CHAT_COMPOSER_INPUT_AREA_PADDING_BLOCK } from '@/ai-chat/composer/constants/AiChatComposerInputAreaPaddingBlock';
import { AI_CHAT_COMPOSER_OVERLAP } from '@/ai-chat/constants/AiChatComposerOverlap';
import { AI_CHAT_COMPOSER_MIN_HEIGHT } from '@/ai-chat/composer/constants/AiChatComposerMinHeight';
import { StyledChatComposerBox } from '@/chat/components/StyledChatComposerBox';
import { AiChatInlineBanner } from '@/ai-chat/components/AiChatInlineBanner';
import { AiChatEmptyState } from '@/ai-chat/composer/components/AiChatEmptyState';
import { AiChatMentionOnlyRepliesCallout } from '@/ai-chat/composer/components/AiChatMentionOnlyRepliesCallout';
import { AiChatParticipantMentionBar } from '@/ai-chat/composer/components/AiChatParticipantMentionBar';
import { AiChatQueuedMessages } from '@/ai-chat/composer/components/AiChatQueuedMessages';
import { AiChatPendingAskGate } from '@/ai-chat/tool-calls/components/AiChatPendingAskGate';
import { AiChatWorkspaceCreditsExhaustedBanner } from '@/ai-chat/usage/components/AiChatWorkspaceCreditsExhaustedBanner';
import { AiChatUsageLimitReachedBanner } from '@/ai-chat/usage/components/AiChatUsageLimitReachedBanner';
import { AiChatUserCreditsExhaustedBanner } from '@/ai-chat/usage/components/AiChatUserCreditsExhaustedBanner';
import { AiChatStandaloneError } from '@/ai-chat/composer/components/AiChatStandaloneError';
import { AiChatComposerAttachmentPreviews } from '@/ai-chat/composer/components/AiChatComposerAttachmentPreviews';
import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { aiChatComposerQuotedMessageIdFamilyState } from '@/ai-chat/states/composer/aiChatComposerQuotedMessageIdFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { AiChatComposerLeftActions } from '@/ai-chat/composer/components/AiChatComposerLeftActions';
import { AiChatDictationEffect } from '@/ai-chat/dictation/components/AiChatDictationEffect';
import { AiChatDictationHint } from '@/ai-chat/dictation/components/AiChatDictationHint';
import { AiChatComposerActionsRow } from '@/ai-chat/components/AiChatComposerActionsRow';
import { AiChatContextUsageButton } from '@/ai-chat/usage/components/AiChatContextUsageButton';
import { AiChatComposerActionsRowContext } from '@/ai-chat/contexts/AiChatComposerActionsRowContext';
import { AiChatSendMessageButton } from '@/ai-chat/composer/components/AiChatSendMessageButton';
import { useSendAiChatComposerMessage } from '@/ai-chat/composer/hooks/useSendAiChatComposerMessage';
import { useAiChatEditor } from '@/ai-chat/composer/hooks/useAiChatEditor';
import { useInsertDictatedText } from '@/ai-chat/dictation/hooks/useInsertDictatedText';
import { AI_CHAT_PAGE_CONTENT_INLINE_PADDING } from '@/ai-chat/constants/AiChatPageContentInlinePadding';
import { useHasAiChatPageContentInset } from '@/ai-chat/hooks/useHasAiChatPageContentInset';
import { useIsAiChatAssistantParticipant } from '@/ai-chat/composer/hooks/useIsAiChatAssistantParticipant';
import { useHasReachedAiChatCreditsCap } from '@/ai-chat/usage/hooks/useHasReachedAiChatCreditsCap';
import { useHasReachedAiChatUsageLimit } from '@/ai-chat/usage/hooks/useHasReachedAiChatUsageLimit';
import { aiChatHasMessageFamilySelector } from '@/ai-chat/states/selectors/aiChatHasMessageFamilySelector';
import { aiModelsState } from '@/client-config/states/aiModelsState';
import { useIsMobile } from 'twenty-ui/utilities';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useCanSendAiChatMessage } from '@/ai-chat/composer/hooks/useCanSendAiChatMessage';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

const StyledInputArea = styled(StyledAiChatContentContainer)<{
  isMobile: boolean;
  hasPageContentInset: boolean;
}>`
  align-items: flex-end;
  background: ${themeCssVariables.background.primary};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: auto;
  padding-bottom: ${({ isMobile }) =>
    isMobile ? '0' : AI_CHAT_COMPOSER_INPUT_AREA_PADDING_BLOCK};
  padding-inline: ${({ hasPageContentInset }) =>
    hasPageContentInset
      ? AI_CHAT_PAGE_CONTENT_INLINE_PADDING
      : themeCssVariables.spacing[4]};
  position: relative;

  &[data-floating] {
    background: linear-gradient(
      to bottom,
      transparent var(--overlap-fade-start, ${AI_CHAT_COMPOSER_OVERLAP}),
      ${themeCssVariables.background.primary} ${AI_CHAT_COMPOSER_OVERLAP}
    );
  }

  &:has([data-approval-composer]) {
    padding-bottom: ${themeCssVariables.spacing[3]};
  }

  &:has([data-pending-tool-calls]) {
    --overlap-fade-start: 0px;
  }
`;

const StyledViewOnlyRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledInputBox = styled(StyledChatComposerBox)<{ isMobile: boolean }>`
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    ${themeCssVariables.boxShadow.color};
  min-height: ${({ isMobile }) =>
    isMobile ? 'auto' : AI_CHAT_COMPOSER_MIN_HEIGHT};

  [data-approval-composer] & {
    border-width: var(--composer-border-width);
    min-height: ${AI_CHAT_COMPOSER_MIN_HEIGHT};
    min-width: 0;
    padding-bottom: ${themeCssVariables.spacing[10]};
    position: relative;
    transition:
      border-radius var(--composer-transition),
      corner-shape var(--composer-transition),
      min-height var(--composer-transition),
      padding var(--composer-transition);
  }

  [data-compact-composer] & {
    border-radius: ${themeCssVariables.spacing[5]};
    corner-shape: round;
    min-height: ${themeCssVariables.spacing[10]};
    padding: 0;
  }
`;

const StyledComposerStack = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const StyledApprovalAvatar = styled.div`
  display: flex;
  inset-inline-start: calc(
    ${themeCssVariables.spacing[2]} + var(--composer-border-width)
  );
  opacity: 0;
  pointer-events: none;
  position: absolute;
  top: calc(${themeCssVariables.spacing[2]} + var(--composer-border-width));
  transition: opacity var(--composer-transition);

  [data-compact-composer] & {
    opacity: 1;
  }
`;

const StyledEditorWrapper = styled.div<{ isMobile: boolean }>`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;

  [data-approval-composer] & .tiptap {
    box-sizing: border-box;
    interpolate-size: allow-keywords;
    transition:
      height var(--composer-transition),
      padding var(--composer-transition);
  }

  [data-compact-composer] & .tiptap {
    height: calc(
      ${themeCssVariables.spacing[10]} - 2 * var(--composer-border-width)
    );
    overflow: hidden;
    padding-block: calc(
      ${themeCssVariables.spacing[3]} - var(--composer-border-width)
    );
    padding-inline-start: calc(
      ${themeCssVariables.spacing[9]} + var(--composer-border-width)
    );
    padding-inline-end: ${themeCssVariables.spacing[10]};

    p,
    p.is-editor-empty:first-of-type::before {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    p.is-editor-empty:first-of-type::before {
      height: auto;
    }
  }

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
  position: relative;
`;

const EditableAiChatEditorSection = () => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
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
  const isAssistantParticipant = useIsAiChatAssistantParticipant();
  const isAssistantInConversation = !isDirectMessage && isAssistantParticipant;

  const { sendAiChatComposerMessage } = useSendAiChatComposerMessage();
  const { editor, hasPendingApproval } = useAiChatEditor({
    onSend: sendAiChatComposerMessage,
  });

  const [isInputHovered, setIsInputHovered] = useState(false);
  const insertDictatedText = useInsertDictatedText(editor);
  const [dictationInterimText, setDictationInterimText] = useState('');
  const aiChatComposerAttachments = useAtomFamilyStateValue(
    aiChatComposerAttachmentsFamilyState,
    { threadId },
  );
  const aiChatComposerLocalFiles = useAtomFamilyStateValue(
    aiChatComposerLocalFilesFamilyState,
    { threadId },
  );
  const aiChatComposerQuotedMessageId = useAtomFamilyStateValue(
    aiChatComposerQuotedMessageIdFamilyState,
    { threadId },
  );
  const canCollapse =
    aiChatComposerAttachments.length === 0 &&
    aiChatComposerLocalFiles.length === 0 &&
    !isDefined(aiChatComposerQuotedMessageId) &&
    !isNonEmptyString(dictationInterimText);

  const composer = (
    <StyledInputBox isMobile={isMobile}>
      <AiChatComposerQuote />
      <AiChatComposerAttachmentPreviews />
      <StyledEditorWrapper
        isMobile={isMobile}
        onPointerEnter={(event) => {
          if (hasPendingApproval && event.pointerType === 'mouse') {
            setIsInputHovered(true);
          }
        }}
        onPointerLeave={() => setIsInputHovered(false)}
      >
        {hasPendingApproval && (
          <StyledApprovalAvatar>
            <AiChatAssistantAvatar
              size={20}
              activity={isInputHovered ? 'idle' : 'static'}
              followsPointer={isInputHovered}
            />
          </StyledApprovalAvatar>
        )}
        <EditorContent editor={editor} />
      </StyledEditorWrapper>
      {!isDirectMessage && (
        <AiChatDictationHint interimText={dictationInterimText} />
      )}
      <AiChatComposerActionsRow
        leftActions={
          <AiChatComposerLeftActions
            editor={editor}
            isDirectMessage={isDirectMessage}
            isContextUsageHidden={!isAssistantInConversation}
          />
        }
        modelTierDropdownId="ai-chat-model-tier-dropdown"
        isModelPickerHidden={!isAssistantInConversation}
        sendButton={
          <AiChatSendMessageButton isDisabled={!canSendAiChatMessage} />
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
        <AiChatDictationEffect
          onInterimText={setDictationInterimText}
          onFinalText={insertDictatedText}
        />
      )}
      {!aiChatHasMessage && (
        <StyledMessageListPlaceholder>
          {!isDirectMessage && <AiChatEmptyState />}
          <AiChatStandaloneError />
        </StyledMessageListPlaceholder>
      )}

      <StyledInputArea
        data-floating
        isMobile={isMobile}
        hasPageContentInset={hasPageContentInset}
      >
        {hasNoEnabledModels && isAssistantInConversation && (
          <AiChatInlineBanner>{t`No AI provider is configured on this instance.`}</AiChatInlineBanner>
        )}
        {hasReachedAiChatCreditsCap && isAssistantInConversation && (
          <AiChatWorkspaceCreditsExhaustedBanner />
        )}
        {shouldShowUsageLimitBanner && isAssistantInConversation && (
          <AiChatUsageLimitReachedBanner />
        )}
        {isAssistantInConversation && <AiChatUserCreditsExhaustedBanner />}
        {isAssistantInConversation && <AiChatMentionOnlyRepliesCallout />}
        {!isDirectMessage && <AiChatParticipantMentionBar editor={editor} />}
        <StyledComposerStack>
          <AiChatQueuedMessages />
          <AiChatPendingAskGate canCollapse={canCollapse}>
            {composer}
          </AiChatPendingAskGate>
        </StyledComposerStack>
      </StyledInputArea>
    </>
  );
};

export const AiChatEditorSection = () => {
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
              <AiChatContextUsageButton />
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
        <AiChatStandaloneError />
      </StyledInputArea>
    );
  }
  return <EditableAiChatEditorSection />;
};
