import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  type AskQuestionResponse,
  type AskQuestionToolStatus,
} from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';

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

// ask_question pauses the turn: its input is the question, its result says whether it was answered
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
  const status =
    ASK_QUESTION_TOOL_STATUSES.find(
      (candidate) => candidate === result.status,
    ) ?? 'pending';

  return {
    question: input,
    status,
    answer: isAskQuestionResponse(result.answer) ? result.answer : null,
  };
};
