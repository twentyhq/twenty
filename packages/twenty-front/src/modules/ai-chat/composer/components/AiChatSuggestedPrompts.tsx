import { isDefined } from 'twenty-shared/utils';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { serializePlainTextAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializePlainTextAsAdvancedTextEditorDocument';
import { getAiChatSuggestedPrompts } from '@/ai-chat/suggested-prompts/utils/getAiChatSuggestedPrompts';
import { useAiChatSuggestedPromptsContext } from '@/ai-chat/suggested-prompts/hooks/useAiChatSuggestedPromptsContext';
import { useApplyAiChatPromptInChat } from '@/ai-chat/composer/hooks/useApplyAiChatPromptInChat';
import { type SuggestedPrompt } from '@/ai-chat/suggested-prompts/types/SuggestedPrompt';

const StyledPromptList = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;
`;

const pickRandom = <TItem,>(items: TItem[]): TItem =>
  items[Math.floor(Math.random() * items.length)];

export const AiChatSuggestedPrompts = () => {
  const { t: resolveMessage } = useLingui();
  const aiChatSuggestedPromptsContext = useAiChatSuggestedPromptsContext();
  const { applyAiChatPromptInChat } = useApplyAiChatPromptInChat();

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
    <StyledPromptList>
      {suggestedPrompts.map((suggestedPrompt) => (
        <Button
          key={suggestedPrompt.id}
          startIcon={
            isDefined(suggestedPrompt.Icon) ? (
              <suggestedPrompt.Icon />
            ) : undefined
          }
          onClick={() => handleClick(suggestedPrompt)}
          variant="outline"
        >
          {resolveMessage(suggestedPrompt.label)}
        </Button>
      ))}
    </StyledPromptList>
  );
};
