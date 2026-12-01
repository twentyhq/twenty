import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import {
  type AskQuestionItem,
  type AskQuestionResponse,
  type AskQuestionToolStatus,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconCheck, IconHelpCircle, IconX } from 'twenty-ui/icon';
import { Button, Input } from 'twenty-ui/primitives/input';

import { i18n } from '../../shared/i18n';
import { formatQuestionAnswer } from '../../utils/agent-chat/formatQuestionAnswer';

type QuestionCardProps = {
  question: AskQuestionItem;
  status: AskQuestionToolStatus;
  answer: AskQuestionResponse | null;
  isAnswerDisabled: boolean;
  onAnswer: (response: AskQuestionResponse) => void;
};

export const QuestionCard = ({
  question,
  status,
  answer,
  isAnswerDisabled,
  onAnswer,
}: QuestionCardProps) => {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [freeText, setFreeText] = useState('');

  if (status !== 'pending') {
    return (
      <div className="approval-outcome" data-status={status}>
        <div className="approval-outcome-line">
          {status === 'answered' ? (
            <IconCheck size={14} />
          ) : (
            <IconX size={14} />
          )}
          <span>
            {status === 'answered' && isDefined(answer)
              ? i18n._('Answered · {answer}', {
                  answer: formatQuestionAnswer({ question, answer }),
                })
              : i18n._('Skipped · {question}', { question: question.question })}
          </span>
        </div>
      </div>
    );
  }

  const isMultiSelect = question.allowMultiSelect ?? false;
  const trimmedFreeText = freeText.trim();
  const canSend =
    !isAnswerDisabled &&
    (isNonEmptyArray(selectedIndices) || isNonEmptyString(trimmedFreeText));

  const selectOption = (optionIndex: number) => {
    if (!isMultiSelect) {
      onAnswer({ selectedOptionIndices: [optionIndex] });

      return;
    }

    setSelectedIndices((currentIndices) =>
      currentIndices.includes(optionIndex)
        ? currentIndices.filter((index) => index !== optionIndex)
        : [...currentIndices, optionIndex],
    );
  };

  const send = () => {
    if (!canSend) {
      return;
    }

    // The server ignores selected options when free text is present (ask_question buildAnswerText)
    onAnswer(
      isNonEmptyString(trimmedFreeText)
        ? { selectedOptionIndices: [], freeText: trimmedFreeText }
        : { selectedOptionIndices: selectedIndices },
    );
  };

  return (
    <section className="approval-card" aria-label={question.question}>
      <header className="approval-card-header">
        <IconHelpCircle size={16} />
        <span>{question.header}</span>
      </header>
      <div className="approval-card-body">
        <strong>{question.question}</strong>
        <div className="question-options" role="group">
          {question.options.map((option, optionIndex) => (
            <button
              key={option.label}
              type="button"
              className="question-option"
              aria-pressed={
                isMultiSelect
                  ? selectedIndices.includes(optionIndex)
                  : undefined
              }
              disabled={isAnswerDisabled}
              onClick={() => selectOption(optionIndex)}
            >
              <span>
                {option.label}
                {(option.isRecommended ?? false) && (
                  <span className="muted"> · {i18n._('Recommended')}</span>
                )}
              </span>
              {isNonEmptyString(option.description) && (
                <span className="muted">{option.description}</span>
              )}
            </button>
          ))}
        </div>
        <form
          className="question-free-text"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <Input
            aria-label={i18n._('Other answer')}
            placeholder={i18n._('Or type your answer…')}
            value={freeText}
            onChange={(event) => setFreeText(event.target.value)}
            disabled={isAnswerDisabled}
          />
          {(isMultiSelect || isNonEmptyString(trimmedFreeText)) && (
            <Button
              type="submit"
              variant="solid"
              color="accent"
              size="sm"
              disabled={!canSend}
            >
              {i18n._('Send')}
            </Button>
          )}
        </form>
      </div>
    </section>
  );
};
