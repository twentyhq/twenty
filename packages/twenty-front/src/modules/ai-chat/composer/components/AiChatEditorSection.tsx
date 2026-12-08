import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useCurrentAiChatThreadAccess } from '@/ai-chat/threads/hooks/useCurrentAiChatThreadAccess';
import { StyledAiChatContentContainer } from '@/ai-chat/components/StyledAiChatContentContainer';
import { type RefObject, useCallback, useState } from 'react';

import { styled } from '@linaria/react';
import { EditorContent } from '@tiptap/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatComposerQuote } from '@/ai-chat/composer/components/AiChatComposerQuote';
import { AI_CHAT_COMPOSER_INPUT_AREA_PADDING_BLOCK } from '@/ai-chat/composer/constants/AiChatComposerInputAreaPaddingBlock';
import { AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE } from '@/ai-chat/constants/AiChatComposerOverlapCssVariable';
import { publishAiChatComposerOverlap } from '@/ai-chat/composer/utils/publishAiChatComposerOverlap';
import { AI_CHAT_COMPOSER_MIN_HEIGHT } from '@/ai-chat/composer/constants/AiChatComposerMinHeight';
import { StyledChatComposerBox } from '@/chat/components/StyledChatComposerBox';
import { AiChatInlineBanner } from '@/ai-chat/components/AiChatInlineBanner';
import { AiChatEmptyState } from '@/ai-chat/composer/components/AiChatEmptyState';
import { AiChatParticipantMentionBar } from '@/ai-chat/composer/components/AiChatParticipantMentionBar';
import { AiChatQueuedMessages } from '@/ai-chat/composer/components/AiChatQueuedMessages';
import { AiChatPendingAskGate } from '@/ai-chat/tool-calls/components/AiChatPendingAskGate';
import { AiChatWorkspaceCreditsExhaustedBanner } from '@/ai-chat/usage/components/AiChatWorkspaceCreditsExhaustedBanner';
import { AiChatUsageLimitReachedBanner } from '@/ai-chat/usage/components/AiChatUsageLimitReachedBanner';
import { AiChatUserCreditsExhaustedBanner } from '@/ai-chat/usage/components/AiChatUserCreditsExhaustedBanner';
import { AiChatStandaloneError } from '@/ai-chat/composer/components/AiChatStandaloneError';
import { AiChatComposerAttachmentPreviews } from '@/ai-chat/composer/components/AiChatComposerAttachmentPreviews';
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
import { isDefined } from 'twenty-shared/utils';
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
    background: transparent;
    margin-top: calc(-1 * var(${AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE}, 0px));
    pointer-events: none;
    z-index: 1;

    > * {
      pointer-events: auto;
    }
  }
`;

const StyledViewOnlyRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledInputBox = styled(StyledChatComposerBox)<{ isMobile: boolean }>`
  background:
    linear-gradient(
      ${themeCssVariables.background.transparent.lighter},
      ${themeCssVariables.background.transparent.lighter}
    ),
    ${themeCssVariables.background.primary};
  box-shadow: 0 0 20px 0 ${themeCssVariables.boxShadow.color};
  min-height: ${({ isMobile }) =>
    isMobile ? 'auto' : AI_CHAT_COMPOSER_MIN_HEIGHT};
`;

const StyledComposerStack = styled.div<{ isMobile: boolean }>`
  display: flex;
  flex-direction: column;
  position: relative;
  width: 100%;
  z-index: 0;

  [data-floating] > &::after {
    background: ${themeCssVariables.background.primary};
    bottom: ${({ isMobile }) =>
      isMobile
        ? '0'
        : `calc(-1 * ${AI_CHAT_COMPOSER_INPUT_AREA_PADDING_BLOCK})`};
    content: '';
    inset-inline: 0;
    pointer-events: none;
    position: absolute;
    top: 50%;
    z-index: -1;
  }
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
  position: relative;
`;

type AiChatEditorSectionProps = {
  overlapContainerRef?: RefObject<HTMLElement | null>;
};

type EditableAiChatEditorSectionProps = AiChatEditorSectionProps;

const EditableAiChatEditorSection = ({
  overlapContainerRef,
}: EditableAiChatEditorSectionProps) => {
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
  const { editor } = useAiChatEditor({ onSend: sendAiChatComposerMessage });

  const insertDictatedText = useInsertDictatedText(editor);
  const [dictationInterimText, setDictationInterimText] = useState('');

  const composer = (
    <StyledInputBox isMobile={isMobile}>
      <AiChatComposerQuote />
      <AiChatComposerAttachmentPreviews />
      <StyledEditorWrapper isMobile={isMobile}>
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

  const isFloating = aiChatHasMessage && isDefined(overlapContainerRef);
  const publishComposerOverlap = useCallback(
    (composerElement: HTMLDivElement | null) => {
      if (!isDefined(overlapContainerRef)) {
        return;
      }

      return publishAiChatComposerOverlap({
        composerElement,
        overlapContainerRef,
      });
    },
    [overlapContainerRef],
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
        ref={isFloating ? publishComposerOverlap : undefined}
        data-floating={isFloating || undefined}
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
        {!isDirectMessage && <AiChatParticipantMentionBar editor={editor} />}
        <StyledComposerStack isMobile={isMobile}>
          <AiChatQueuedMessages />
          <AiChatPendingAskGate>{composer}</AiChatPendingAskGate>
        </StyledComposerStack>
      </StyledInputArea>
    </>
  );
};

export const AiChatEditorSection = ({
  overlapContainerRef,
}: AiChatEditorSectionProps) => {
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
  return (
    <EditableAiChatEditorSection overlapContainerRef={overlapContainerRef} />
  );
};
