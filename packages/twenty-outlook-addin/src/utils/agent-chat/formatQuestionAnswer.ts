import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  type AskQuestionResponse,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const formatQuestionAnswer = ({
  question,
  answer,
}: {
  question: Pick<AskQuestionItem, 'options'>;
  answer: AskQuestionResponse;
}): string =>
  [
    ...answer.selectedOptionIndices.map(
      (index) => question.options[index]?.label,
    ),
    answer.freeText,
  ]
    .filter((part) => isDefined(part) && isNonEmptyString(part))
    .join(', ');
