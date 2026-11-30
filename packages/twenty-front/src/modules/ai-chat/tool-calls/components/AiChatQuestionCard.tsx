import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type KeyboardEvent, useState } from 'react';
import {
  type AskQuestionAnswer,
  type AskQuestionItem,
  type AskQuestionToolResult,
  type AskQuestionsToolResult,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { CountPager } from 'twenty-ui/components/navigation';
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
  line-height: 1.4;
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
`;

const StyledOptionsList = styled(StyledAiChatToolCallApprovalCardBody)`
  gap: 0;
  padding: 0;
`;

const areAllQuestionsAnswered = (
  questions: AskQuestionItem[],
  selectedByQuestion: Record<number, number[]>,
  freeTextByQuestion: Record<number, string>,
  otherSelectedByQuestion: Record<number, boolean>,
) =>
  questions.every(
    (_, index) =>
      (selectedByQuestion[index]?.length ?? 0) > 0 ||
      (otherSelectedByQuestion[index] &&
        (freeTextByQuestion[index] ?? '').trim().length > 0),
  );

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
  const { toolCallId } = pendingQuestion;
  const questions =
    pendingQuestion.kind === 'question'
      ? [pendingQuestion.question]
      : pendingQuestion.questions;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedByQuestion, setSelectedByQuestion] = useState<
    Record<number, number[]>
  >({});
  const [freeTextByQuestion, setFreeTextByQuestion] = useState<
    Record<number, string>
  >({});
  const [otherSelectedByQuestion, setOtherSelectedByQuestion] = useState<
    Record<number, boolean>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { answerAiChatToolCall } = useAnswerAiChatToolCall();

  const currentQuestion = questions[currentIndex];
  const hasMultipleQuestions = questions.length > 1;
  const isLastQuestion = currentIndex === questions.length - 1;

  const buildAnswers = (
    selected: Record<number, number[]>,
    otherSelected: Record<number, boolean>,
  ): AskQuestionAnswer[] =>
    questions.map((_, index) => {
      const trimmedFreeText = (freeTextByQuestion[index] ?? '').trim();
      const shouldIncludeFreeText =
        (otherSelected[index] ?? false) && trimmedFreeText.length > 0;

      return {
        questionIndex: index,
        selectedOptionIndices: selected[index] ?? [],
        freeText: shouldIncludeFreeText ? trimmedFreeText : undefined,
      };
    });

  const submit = async (answers: AskQuestionAnswer[]) => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    const [{ selectedOptionIndices, freeText }] = answers;
    const isAnswered = await answerAiChatToolCall(
      pendingQuestion.kind === 'question'
        ? {
            toolCallId,
            response: { selectedOptionIndices, freeText },
            optimisticToolOutput: {
              success: true,
              result: {
                question: pendingQuestion.question,
                status: 'answered',
                answer: { selectedOptionIndices, freeText },
              } satisfies AskQuestionToolResult,
            },
          }
        : {
            toolCallId,
            response: { answers },
            optimisticToolOutput: {
              success: true,
              result: {
                questions,
                status: 'answered',
                answers,
              } satisfies AskQuestionsToolResult,
            },
          },
    );

    if (!isAnswered) {
      setIsSubmitting(false);
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    if (currentQuestion.allowMultiSelect === true) {
      setSelectedByQuestion((previous) => {
        const current = previous[currentIndex] ?? [];
        const next = current.includes(optionIndex)
          ? current.filter((value) => value !== optionIndex)
          : [...current, optionIndex];

        return { ...previous, [currentIndex]: next };
      });

      return;
    }

    setSelectedByQuestion((previous) => ({
      ...previous,
      [currentIndex]: [optionIndex],
    }));
    setOtherSelectedByQuestion((previous) => ({
      ...previous,
      [currentIndex]: false,
    }));
  };

  const selectOther = () => {
    setOtherSelectedByQuestion((previous) => ({
      ...previous,
      [currentIndex]: true,
    }));

    if (currentQuestion.allowMultiSelect !== true) {
      setSelectedByQuestion((previous) => ({
        ...previous,
        [currentIndex]: [],
      }));
    }
  };

  const handleOtherTextChange = (value: string) => {
    setFreeTextByQuestion((previous) => ({
      ...previous,
      [currentIndex]: value,
    }));

    if (value.trim().length > 0) {
      selectOther();
    }
  };

  const handleOtherClick = () => {
    if ((freeTextByQuestion[currentIndex] ?? '').trim().length > 0) {
      selectOther();
    }
  };

  const allQuestionsAnswered = areAllQuestionsAnswered(
    questions,
    selectedByQuestion,
    freeTextByQuestion,
    otherSelectedByQuestion,
  );

  const handleSend = () => {
    if (!allQuestionsAnswered) {
      return;
    }

    void submit(buildAnswers(selectedByQuestion, otherSelectedByQuestion));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !isTouchDevice) {
      event.preventDefault();

      if (!isLastQuestion) {
        setCurrentIndex(currentIndex + 1);

        return;
      }

      handleSend();
    }
  };

  const isMultiSelect = currentQuestion.allowMultiSelect ?? false;
  const selectedOptionIndices = selectedByQuestion[currentIndex] ?? [];
  // In multi-select, typed text is always sent, so only single choice needs the check.
  const isOtherSelected =
    !isMultiSelect &&
    (otherSelectedByQuestion[currentIndex] ?? false) &&
    (freeTextByQuestion[currentIndex] ?? '').trim().length > 0;

  const isCurrentQuestionAnswered = areAllQuestionsAnswered(
    [currentQuestion],
    { 0: selectedByQuestion[currentIndex] ?? [] },
    { 0: freeTextByQuestion[currentIndex] ?? '' },
    { 0: otherSelectedByQuestion[currentIndex] ?? false },
  );

  return (
    <StyledAiChatAskCard isPadded>
      <StyledQuestionHeaderRow>
        <StyledQuestionIcon aria-hidden="true">
          <IconHelpCircle size={theme.icon.size.md} />
        </StyledQuestionIcon>
        <StyledQuestionText>
          <TextWithChatReferences text={currentQuestion.question} />
        </StyledQuestionText>
        {hasMultipleQuestions && (
          <CountPager
            aria-label={t`Questions`}
            index={currentIndex}
            count={questions.length}
            onIndexChange={setCurrentIndex}
            positionText={`${currentIndex + 1}/${questions.length}`}
            previousLabel={t`Previous`}
            nextLabel={t`Next question`}
          />
        )}
      </StyledQuestionHeaderRow>

      <StyledOptionsList>
        <DropdownMenuItemsContainer
          scrollable={false}
          isMultiSelect={isMultiSelect}
        >
          {currentQuestion.options.map((option, optionIndex) => (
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
          value={freeTextByQuestion[currentIndex] ?? ''}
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
          disabled={
            isSubmitting ||
            (isLastQuestion
              ? !allQuestionsAnswered
              : !isCurrentQuestionAnswered)
          }
          loading={isSubmitting}
          onClick={
            isLastQuestion
              ? handleSend
              : () => setCurrentIndex(currentIndex + 1)
          }
        >
          {isLastQuestion ? t`Send` : t`Next`}
        </Button>
      </StyledAiChatAskCardFooter>
    </StyledAiChatAskCard>
  );
};
