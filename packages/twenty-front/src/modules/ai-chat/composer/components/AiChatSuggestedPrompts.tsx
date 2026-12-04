import { isDefined } from 'twenty-shared/utils';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { LightButton } from 'twenty-ui/components/input';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { serializePlainTextAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializePlainTextAsAdvancedTextEditorDocument';
import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { getAiChatSuggestedPrompts } from '@/ai-chat/suggested-prompts/utils/getAiChatSuggestedPrompts';
import { useAiChatSuggestedPromptsContext } from '@/ai-chat/suggested-prompts/hooks/useAiChatSuggestedPromptsContext';
import { useApplyAiChatPromptInChat } from '@/ai-chat/composer/hooks/useApplyAiChatPromptInChat';
import { type SuggestedPrompt } from '@/ai-chat/suggested-prompts/types/SuggestedPrompt';

const StyledContainer = styled.div<{ isCentered: boolean }>`
  align-items: ${({ isCentered }) => (isCentered ? 'center' : 'stretch')};
  display: flex;
  flex-direction: column;
  gap: ${({ isCentered }) =>
    isCentered ? themeCssVariables.spacing[6] : themeCssVariables.spacing[2]};
  padding: ${({ isCentered }) =>
    isCentered
      ? `0 0 ${themeCssVariables.spacing[4]}`
      : themeCssVariables.spacing[2]};
`;

const StyledTitle = styled.h2<{ isCentered: boolean }>`
  align-content: center;
  color: ${themeCssVariables.font.color.primary};
  display: grid;
  font-size: ${({ isCentered }) =>
    isCentered
      ? themeCssVariables.font.size.xxl
      : themeCssVariables.font.size.sm};
  font-weight: ${({ isCentered }) =>
    isCentered
      ? themeCssVariables.font.weight.semiBold
      : themeCssVariables.font.weight.medium};
  height: ${({ isCentered }) => (isCentered ? 'auto' : '24px')};
  line-height: ${({ isCentered }) =>
    isCentered ? themeCssVariables.text.lineHeight.md : 'inherit'};
  margin: 0;
  padding: 0 ${themeCssVariables.spacing[2]};
  text-align: ${({ isCentered }) => (isCentered ? 'center' : 'left')};
`;

const StyledPromptList = styled.div<{ isCentered: boolean }>`
  align-items: ${({ isCentered }) => (isCentered ? 'center' : 'flex-start')};
  display: flex;
  flex-direction: ${({ isCentered }) => (isCentered ? 'row' : 'column')};
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;
`;

const pickRandom = <TItem,>(items: TItem[]): TItem =>
  items[Math.floor(Math.random() * items.length)];

type AiChatSuggestedPromptsProps = {
  isCentered?: boolean;
};

export const AiChatSuggestedPrompts = ({
  isCentered = false,
}: AiChatSuggestedPromptsProps) => {
  const { t } = useLingui();
  const { t: resolveMessage } = useLingui();
  const aiChatSuggestedPromptsContext = useAiChatSuggestedPromptsContext();
  const { applyAiChatPromptInChat } = useApplyAiChatPromptInChat();
  const { isAvatarAnimated } = useAiChatAssistantProfile();

  const suggestedPrompts = getAiChatSuggestedPrompts(
    aiChatSuggestedPromptsContext,
  );

  const handleClick = (suggestedPrompt: SuggestedPrompt) => {
    applyAiChatPromptInChat({
      serializedDocument: serializePlainTextAsAdvancedTextEditorDocument(
        resolveMessage(pickRandom(suggestedPrompt.prompts)),
      ),
      mode: suggestedPrompt.mode ?? 'PREFILL',
    });
  };

  return (
    <StyledContainer isCentered={isCentered}>
      {isCentered && (
        <AiChatAssistantAvatar
          size={40}
          activity={isAvatarAnimated ? 'idle' : 'static'}
          followsPointer={isAvatarAnimated}
        />
      )}
      <StyledTitle isCentered={isCentered}>
        {isCentered ? t`How can I help you?` : t`What can I help you with?`}
      </StyledTitle>
      <StyledPromptList isCentered={isCentered}>
        {suggestedPrompts.map((suggestedPrompt) => {
          const startIcon = isDefined(suggestedPrompt.Icon) ? (
            <suggestedPrompt.Icon />
          ) : undefined;

          return isCentered ? (
            <Button
              key={suggestedPrompt.id}
              startIcon={startIcon}
              onClick={() => handleClick(suggestedPrompt)}
              variant="outline"
            >
              {resolveMessage(suggestedPrompt.label)}
            </Button>
          ) : (
            <LightButton
              key={suggestedPrompt.id}
              startIcon={startIcon}
              onClick={() => handleClick(suggestedPrompt)}
            >
              {resolveMessage(suggestedPrompt.label)}
            </LightButton>
          );
        })}
      </StyledPromptList>
    </StyledContainer>
  );
};
