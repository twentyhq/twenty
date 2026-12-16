import { isNonEmptyArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { ALLO_LINK_PAST_CALLS_MAX_ATTEMPTS } from 'src/constants/allo-link-past-calls-max-attempts.constant';
import { ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB } from 'src/constants/allo-link-past-calls-people-per-job.constant';
import { ALLO_LINK_PAST_CALLS_RETRY_DELAY_MILLISECONDS } from 'src/constants/allo-link-past-calls-retry-delay-milliseconds.constant';
import {
  AlloPastCallLinkingService,
  type AlloPastCallLinkingResult,
} from 'src/logic-functions/services/allo-past-call-linking.service';
import { enqueueAlloLinkPastCallsJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-link-past-calls-jobs-or-throw.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloLinkPastCallsJobResult =
  | ({ success: true } & AlloPastCallLinkingResult)
  | { success: false; error: string; nextAttempt?: number };

export const alloLinkPastCallsJobHandler = async ({
  chainId,
  personIds,
  attempt,
}: {
  chainId?: unknown;
  personIds?: unknown;
  attempt?: unknown;
}): Promise<AlloLinkPastCallsJobResult> => {
  if (
    !isNonEmptyString(chainId) ||
    !isNonEmptyArray(personIds) ||
    personIds.length > ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB ||
    !personIds.every(isNonEmptyString) ||
    !isNumber(attempt) ||
    !Number.isInteger(attempt) ||
    attempt < 1
  ) {
    return { success: false, error: 'Invalid Allo past call linking job' };
  }

  try {
    return {
      success: true,
      ...(await new AlloPastCallLinkingService().linkPastCallsOfPeopleOrThrow(
        personIds,
      )),
    };
  } catch (error) {
    const message = `[allo] Could not link past calls: ${toErrorMessage(error)}`;

    if (attempt >= ALLO_LINK_PAST_CALLS_MAX_ATTEMPTS) {
      throw new RetryableLogicFunctionError(message);
    }

    await enqueueAlloLinkPastCallsJobsOrThrow({
      chainId,
      personIds,
      attempt: attempt + 1,
      delayMilliseconds:
        ALLO_LINK_PAST_CALLS_RETRY_DELAY_MILLISECONDS * (1 + Math.random()),
    });

    return { success: false, error: message, nextAttempt: attempt + 1 };
  }
};
