import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  type AskQuestionResponse,
} from 'twenty-shared/ai';

export const formatQuestionAnswer = ({
  question,
  answer,
}: {
  question: Pick<AskQuestionItem, 'options'>;
  answer: AskQuestionResponse;
}): string =>
  [
    ...question.options
      .filter((_option, index) => answer.selectedOptionIndices.includes(index))
      .map(({ label }) => label),
    answer.freeText,
  ]
    .filter(isNonEmptyString)
    .join(', ');
