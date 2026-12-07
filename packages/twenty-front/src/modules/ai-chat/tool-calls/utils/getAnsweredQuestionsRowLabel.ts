import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type AskQuestionItem,
  getChatReferencePlainText,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

const getOwnAnswerLabelPrefix = ({
  hasSeveralQuestions,
  hasSummary,
}: {
  hasSeveralQuestions: boolean;
  hasSummary: boolean;
}): string => {
  if (hasSeveralQuestions) {
    return hasSummary ? t`Questions answered:` : t`Questions answered`;
  }

  return hasSummary ? t`Question answered:` : t`Question answered`;
};

const getTeammateAnswerLabelPrefix = ({
  teammateDeciderName,
  hasSeveralQuestions,
  hasSummary,
}: {
  teammateDeciderName: string;
  hasSeveralQuestions: boolean;
  hasSummary: boolean;
}): string => {
  if (hasSeveralQuestions) {
    return hasSummary
      ? t`Questions answered by ${teammateDeciderName}:`
      : t`Questions answered by ${teammateDeciderName}`;
  }

  return hasSummary
    ? t`Question answered by ${teammateDeciderName}:`
    : t`Question answered by ${teammateDeciderName}`;
};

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
  const hasSummary = isNonEmptyString(summary);

  const labelPrefix = isDefined(teammateDeciderName)
    ? getTeammateAnswerLabelPrefix({
        teammateDeciderName,
        hasSeveralQuestions,
        hasSummary,
      })
    : getOwnAnswerLabelPrefix({ hasSeveralQuestions, hasSummary });

  return { labelPrefix, summary };
};
