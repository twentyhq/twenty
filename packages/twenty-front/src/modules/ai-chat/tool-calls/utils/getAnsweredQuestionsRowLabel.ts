import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  getChatReferencePlainText,
} from 'twenty-shared/ai';

export const getAnsweredQuestionsRowLabel = (
  questions: Pick<AskQuestionItem, 'question' | 'header'>[],
): { labelPrefix: string; summary: string } => {
  const hasSeveralQuestions = questions.length > 1;
  const headers = questions.map(({ header }) => header);
  const summary =
    hasSeveralQuestions && headers.every(isNonEmptyString)
      ? headers.join(', ')
      : getChatReferencePlainText(questions[0]?.question ?? '');

  const labelWithSummary = hasSeveralQuestions
    ? t`Questions answered:`
    : t`Question answered:`;
  const labelWithoutSummary = hasSeveralQuestions
    ? t`Questions answered`
    : t`Question answered`;
  const labelPrefix = isNonEmptyString(summary)
    ? labelWithSummary
    : labelWithoutSummary;

  return { labelPrefix, summary };
};
