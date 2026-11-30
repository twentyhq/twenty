import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  type AskQuestionResponse,
  type AskQuestionToolStatus,
} from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

const ASK_QUESTION_TOOL_STATUSES: AskQuestionToolStatus[] = [
  'pending',
  'answered',
  'skipped',
];

const isAskQuestionItem = (value: unknown): value is AskQuestionItem =>
  isPlainObject(value) &&
  isNonEmptyString(value.question) &&
  Array.isArray(value.options) &&
  value.options.every(
    (option) => isPlainObject(option) && isNonEmptyString(option.label),
  );

const isAskQuestionResponse = (value: unknown): value is AskQuestionResponse =>
  isPlainObject(value) &&
  Array.isArray(value.selectedOptionIndices) &&
  value.selectedOptionIndices.every((index) => typeof index === 'number');

export const getQuestionBlockData = ({
  input,
  output,
}: {
  input: unknown;
  output: unknown;
}): {
  question: AskQuestionItem;
  status: AskQuestionToolStatus;
  answer: AskQuestionResponse | null;
} | null => {
  if (!isAskQuestionItem(input)) {
    return null;
  }

  const result =
    isPlainObject(output) && isPlainObject(output.result) ? output.result : {};

  // No status yet means the question is still open; an unknown one is shown as a plain step
  if (!isDefined(result.status)) {
    return { question: input, status: 'pending', answer: null };
  }

  const status = ASK_QUESTION_TOOL_STATUSES.find(
    (candidate) => candidate === result.status,
  );

  if (!isDefined(status)) {
    return null;
  }

  return {
    question: input,
    status,
    answer: isAskQuestionResponse(result.answer) ? result.answer : null,
  };
};
