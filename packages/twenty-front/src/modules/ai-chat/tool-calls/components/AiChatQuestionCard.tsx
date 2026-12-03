import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type KeyboardEvent, useState } from 'react';
import { type AskQuestionToolResult } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconHelpCircle } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { useIsTouchDevice } from 'twenty-ui/utilities';

import { StyledAiChatAskCard } from '@/ai-chat/tool-calls/components/StyledAiChatAskCard';
import { StyledAiChatAskCardFooter } from '@/ai-chat/tool-calls/components/StyledAiChatAskCardFooter';
import { StyledAiChatToolCallApprovalCardBody } from '@/ai-chat/tool-calls/components/StyledAiChatToolCallApprovalCardBody';
import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatQuestionOptionItem } from '@/ai-chat/tool-calls/components/AiChatQuestionOptionItem';
import { AiChatQuestionOtherOption } from '@/ai-chat/tool-calls/components/AiChatQuestionOtherOption';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { type AiChatPendingQuestion } from '@/ai-chat/tool-calls/types/AiChatPendingQuestion';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';

const StyledQuestionHeaderRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  min-height: ${themeCssVariables.spacing[6]};
  padding-left: ${themeCssVariables.spacing[1]};
`;

const StyledQuestionIcon = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  flex-shrink: 0;
`;

const StyledQuestionText = styled.p`
  color: ${themeCssVariables.font.color.primary};
  flex: 1 0 0;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  line-height: ${themeCssVariables.spacing[6]};
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
`;

const StyledOptionsList = styled(StyledAiChatToolCallApprovalCardBody)`
  gap: 0;
  padding: 0;
`;

type AiChatQuestionCardProps = {
  pendingQuestion: AiChatPendingQuestion;
  onSkip?: () => void;
};

export const AiChatQuestionCard = ({
  pendingQuestion,
  onSkip,
}: AiChatQuestionCardProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const isTouchDevice = useIsTouchDevice();
  const { toolCallId, question } = pendingQuestion;

  const [selectedOptionIndices, setSelectedOptionIndices] = useState<number[]>(
    [],
  );
  const [freeText, setFreeText] = useState('');
  const [isOtherChosen, setIsOtherChosen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { answerAiChatToolCall } = useAnswerAiChatToolCall();

  const isMultiSelect = question.allowMultiSelect ?? false;
  const trimmedFreeText = freeText.trim();
  const hasOtherText = trimmedFreeText.length > 0;
  const isAnswerReady =
    selectedOptionIndices.length > 0 || (isOtherChosen && hasOtherText);

  const handleSelectOption = (optionIndex: number) => {
    if (isMultiSelect) {
      setSelectedOptionIndices((previous) =>
        previous.includes(optionIndex)
          ? previous.filter((value) => value !== optionIndex)
          : [...previous, optionIndex],
      );

      return;
    }

    setSelectedOptionIndices([optionIndex]);
    setIsOtherChosen(false);
  };

  const selectOther = () => {
    setIsOtherChosen(true);

    if (!isMultiSelect) {
      setSelectedOptionIndices([]);
    }
  };

  const handleOtherTextChange = (value: string) => {
    setFreeText(value);

    if (value.trim().length > 0) {
      selectOther();
    }
  };

  const handleOtherClick = () => {
    if (hasOtherText) {
      selectOther();
    }
  };

  const handleSend = async () => {
    if (!isAnswerReady || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    const answer = {
      selectedOptionIndices,
      freeText: isOtherChosen && hasOtherText ? trimmedFreeText : undefined,
    };

    const isAnswered = await answerAiChatToolCall({
      toolCallId,
      response: answer,
      optimisticToolOutput: {
        success: true,
        result: {
          question,
          status: 'answered',
          answer,
        } satisfies AskQuestionToolResult,
      },
    });

    if (!isAnswered) {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !isTouchDevice) {
      event.preventDefault();
      void handleSend();
    }
  };

  const isOtherSelected = !isMultiSelect && isOtherChosen && hasOtherText;

  return (
    <StyledAiChatAskCard isPadded>
      <StyledQuestionHeaderRow>
        <StyledQuestionIcon aria-hidden="true">
          <IconHelpCircle size={theme.icon.size.md} />
        </StyledQuestionIcon>
        <StyledQuestionText>
          <TextWithChatReferences text={question.question} />
        </StyledQuestionText>
      </StyledQuestionHeaderRow>

      <StyledOptionsList>
        <DropdownMenuItemsContainer
          scrollable={false}
          isMultiSelect={isMultiSelect}
        >
          {question.options.map((option, optionIndex) => (
            <AiChatQuestionOptionItem
              key={optionIndex}
              option={option}
              optionIndex={optionIndex}
              isSelected={selectedOptionIndices.includes(optionIndex)}
              isMultiSelect={isMultiSelect}
              onSelect={handleSelectOption}
            />
          ))}
        </DropdownMenuItemsContainer>
        <AiChatQuestionOtherOption
          isMultiSelect={isMultiSelect}
          isSelected={isOtherSelected}
          value={freeText}
          onChange={handleOtherTextChange}
          onClick={handleOtherClick}
          onKeyDown={handleKeyDown}
        />
      </StyledOptionsList>

      <StyledAiChatAskCardFooter>
        {isDefined(onSkip) && (
          <Button size="sm" disabled={isSubmitting} onClick={onSkip}>
            {t`Skip`}
          </Button>
        )}
        <Button
          size="sm"
          variant="solid"
          color="accent"
          disabled={isSubmitting || !isAnswerReady}
          loading={isSubmitting}
          onClick={() => void handleSend()}
        >
          {t`Send`}
        </Button>
      </StyledAiChatAskCardFooter>
    </StyledAiChatAskCard>
  );
};
