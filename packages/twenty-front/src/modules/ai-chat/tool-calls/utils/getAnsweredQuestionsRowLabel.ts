import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  getChatReferencePlainText,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const getAnsweredQuestionsRowLabel = ({
  questions,
  teammateDeciderName,
}: {
  questions: Pick<AskQuestionItem, 'question' | 'header'>[];
  teammateDeciderName?: string;
}): { labelPrefix: string; summary: string } => {
  const hasSeveralQuestions = questions.length > 1;
  const headers = questions.map(({ header }) => header);
  const summary =
    hasSeveralQuestions && headers.every(isNonEmptyString)
      ? headers.join(', ')
      : getChatReferencePlainText(questions[0]?.question ?? '');

  const labels = isDefined(teammateDeciderName)
    ? {
        oneWithSummary: t`Question answered by ${teammateDeciderName}:`,
        severalWithSummary: t`Questions answered by ${teammateDeciderName}:`,
        oneWithoutSummary: t`Question answered by ${teammateDeciderName}`,
        severalWithoutSummary: t`Questions answered by ${teammateDeciderName}`,
      }
    : {
        oneWithSummary: t`Question answered:`,
        severalWithSummary: t`Questions answered:`,
        oneWithoutSummary: t`Question answered`,
        severalWithoutSummary: t`Questions answered`,
      };
  const labelWithSummary = hasSeveralQuestions
    ? labels.severalWithSummary
    : labels.oneWithSummary;
  const labelWithoutSummary = hasSeveralQuestions
    ? labels.severalWithoutSummary
    : labels.oneWithoutSummary;
  const labelPrefix = isNonEmptyString(summary)
    ? labelWithSummary
    : labelWithoutSummary;

  return { labelPrefix, summary };
};
