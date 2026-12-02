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
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { CountPager } from 'twenty-ui/components/navigation';
import { IconHelpCircle } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { useIsTouchDevice } from 'twenty-ui/utilities';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatQuestionOptionItem } from '@/ai-chat/tool-calls/components/AiChatQuestionOptionItem';
import { AiChatQuestionOtherOption } from '@/ai-chat/tool-calls/components/AiChatQuestionOtherOption';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';
import { type AiChatPendingQuestion } from '@/ai-chat/tool-calls/types/AiChatPendingQuestion';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';

const StyledQuestionText = styled.div`
  line-height: ${themeCssVariables.spacing[6]};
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

  const hasOtherText =
    (freeTextByQuestion[currentIndex] ?? '').trim().length > 0;

  const handleOtherClick = () => {
    if (hasOtherText) {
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
  const isOtherSelected =
    !isMultiSelect &&
    (otherSelectedByQuestion[currentIndex] ?? false) &&
    hasOtherText;

  const isCurrentQuestionAnswered = areAllQuestionsAnswered(
    [currentQuestion],
    { 0: selectedByQuestion[currentIndex] ?? [] },
    { 0: freeTextByQuestion[currentIndex] ?? '' },
    { 0: otherSelectedByQuestion[currentIndex] ?? false },
  );

  return (
    <ApprovalCard
      title={
        <StyledQuestionText>
          <TextWithChatReferences text={currentQuestion.question} />
        </StyledQuestionText>
      }
      icon={<IconHelpCircle size={theme.icon.size.md} />}
      hint={
        hasMultipleQuestions && (
          <CountPager
            aria-label={t`Questions`}
            index={currentIndex}
            count={questions.length}
            onIndexChange={setCurrentIndex}
            positionText={`${currentIndex + 1}/${questions.length}`}
            previousLabel={t`Previous`}
            nextLabel={t`Next question`}
          />
        )
      }
      contentVariant="boxedFlush"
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
        </>
      }
    >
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
    </ApprovalCard>
  );
};
