import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_ANSWER_MATCH_TOLERANCE_MILLISECONDS } from 'src/constants/allo-call-answer-match-tolerance-milliseconds.constant';
import { type AlloCallAnsweredEvent } from 'src/logic-functions/types/allo-call-answered-event.type';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';

type AlloCallAnswer = Pick<AlloCallAnsweredEvent, 'startedAt' | 'answeredAt'>;

const ONE_MINUTE_MILLISECONDS = 60_000;

const getLatestAnswerTime = ({
  callStart,
  lengthInMinutes,
}: {
  callStart: number;
  lengthInMinutes: number | null;
}): number => {
  if (!isDefined(lengthInMinutes)) {
    return Number.POSITIVE_INFINITY;
  }

  return (
    callStart +
    lengthInMinutes * ONE_MINUTE_MILLISECONDS +
    ALLO_CALL_ANSWER_MATCH_TOLERANCE_MILLISECONDS
  );
};

export const findAlloCallAnswer = ({
  answers,
  call,
}: {
  answers: AlloCallAnswer[];
  call: Pick<AlloCallCompletedEvent, 'startDate' | 'lengthInMinutes'>;
}): AlloCallAnswer | null => {
  const callStart = Date.parse(call.startDate ?? '');

  if (Number.isNaN(callStart)) {
    return null;
  }

  const latestAnswerTime = getLatestAnswerTime({
    callStart,
    lengthInMinutes: call.lengthInMinutes,
  });
  const getStartGap = (answer: AlloCallAnswer) =>
    Math.abs(Date.parse(answer.startedAt) - callStart);

  const [closestAnswer] = answers
    .filter(
      (answer) =>
        getStartGap(answer) <= ALLO_CALL_ANSWER_MATCH_TOLERANCE_MILLISECONDS &&
        Date.parse(answer.answeredAt) <= latestAnswerTime,
    )
    .sort(
      (answer, otherAnswer) => getStartGap(answer) - getStartGap(otherAnswer),
    );

  return closestAnswer ?? null;
};
