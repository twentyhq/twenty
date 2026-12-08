import { useLingui } from '@lingui/react/macro';
import { type KeyboardEvent, useState, useContext } from 'react';
import {
  type AskQuestionToolResult,
  getChatReferencePlainText,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconHelpCircle } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';
import { useIsTouchDevice } from 'twenty-ui/utilities';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatQuestionOptionItem } from '@/ai-chat/tool-calls/components/AiChatQuestionOptionItem';
import { AiChatQuestionOtherOption } from '@/ai-chat/tool-calls/components/AiChatQuestionOtherOption';
import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { type AiChatPendingQuestion } from '@/ai-chat/tool-calls/types/AiChatPendingQuestion';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';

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
  const { pager } = useContext(AiChatToolCallRequestStackContext);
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
    if (isKeyboardEventComposing(event.nativeEvent)) {
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !isTouchDevice) {
      event.preventDefault();
      void handleSend();
    }
  };

  const isOtherSelected = !isMultiSelect && isOtherChosen && hasOtherText;

  return (
    <ApprovalCard
      title={
        <OverflowingTextWithTooltip
          text={<TextWithChatReferences text={question.question} />}
          tooltipContent={getChatReferencePlainText(question.question)}
          tooltipDelay={TooltipDelay.shortDelay}
          isTooltipMultiline
        />
      }
      icon={<IconHelpCircle size={theme.icon.size.md} />}
      contentVariant="list"
      headerAction={pager}
      actions={
        <>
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
        </>
      }
    >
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
        isSelected={isOtherSelected}
        value={freeText}
        onChange={handleOtherTextChange}
        onClick={handleOtherClick}
        onKeyDown={handleKeyDown}
      />
    </ApprovalCard>
  );
};
