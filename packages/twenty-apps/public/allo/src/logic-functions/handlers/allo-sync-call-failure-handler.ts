import { isNonEmptyString, isNumber } from '@sniptt/guards';
import {
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_SYNC_CALL_RETRY_DELAYS_MS } from 'src/constants/allo-sync-call-retry-delays-ms.constant';
import { ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type EnqueueJobs } from 'src/logic-functions/types/enqueue-jobs.type';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloSyncCallFailureResult =
  | { scheduled: true; delayedAttemptCount: number; delayMs: number }
  | { scheduled: false };

type FailedSyncCall = {
  payload: JsonRecord;
  connectedAccountId: string;
  alloCallId: string;
  delayedAttemptCount: number;
};

const parseFailedSyncCall = (payload: unknown): FailedSyncCall | null => {
  if (!isJsonRecord(payload) || !isJsonRecord(payload.call)) {
    return null;
  }

  const { connectedAccountId, delayedAttemptCount } = payload;
  const alloCallId = payload.call.id;

  if (
    !isNonEmptyString(connectedAccountId) ||
    !isNonEmptyString(alloCallId) ||
    !isNumber(delayedAttemptCount) ||
    !Number.isInteger(delayedAttemptCount) ||
    delayedAttemptCount < 0
  ) {
    return null;
  }

  return { payload, connectedAccountId, alloCallId, delayedAttemptCount };
};

const giveUp = (reason: string): AlloSyncCallFailureResult => {
  console.error(`[allo] Gave up saving ${reason}`);

  return { scheduled: false };
};

export const alloSyncCallFailureHandler = async ({
  failure,
  retry,
  enqueueJobs,
}: {
  failure: Pick<LogicFunctionJobFailure<unknown>, 'payload' | 'error' | 'job'>;
  retry: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>;
  enqueueJobs: EnqueueJobs;
}): Promise<AlloSyncCallFailureResult> => {
  const failedSyncCall = parseFailedSyncCall(failure.payload);
  const failedJobId = failure.job.id;

  if (!isDefined(failedSyncCall) || !isNonEmptyString(failedJobId)) {
    return giveUp(
      `an Allo call whose queued payload is malformed (${failure.error.type})`,
    );
  }

  const { payload, connectedAccountId, alloCallId, delayedAttemptCount } =
    failedSyncCall;
  const callLabel = `Allo call ${alloCallId} of Allo connection ${connectedAccountId}`;
  const delayMs = ALLO_SYNC_CALL_RETRY_DELAYS_MS[delayedAttemptCount];

  if (!isDefined(delayMs)) {
    return giveUp(
      `${callLabel} after ${delayedAttemptCount} delayed attempts (${failure.error.type})`,
    );
  }

  const nextDelayedAttemptCount = delayedAttemptCount + 1;

  // Keyed on the failed job so a platform rerun of this hook dedupes but another chain never collides
  const jobId = `${failedJobId}.retry`;

  const enqueueError = await enqueueJobs({
    logicFunctionUniversalIdentifier:
      ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId,
        payload: { ...payload, delayedAttemptCount: nextDelayedAttemptCount },
      },
    ],
    delayMs,
  }).then(
    () => null,
    (error: unknown) => ({ error }),
  );

  if (isDefined(enqueueError)) {
    if (retry.retryCount < retry.maxRetries) {
      throw new RetryableLogicFunctionError(
        `[allo] Could not queue another attempt for ${callLabel}`,
      );
    }

    // Queue errors name sizes and limits, never the payload
    return giveUp(
      `${callLabel}: Twenty refused to queue another attempt (${failure.error.type}): ${toErrorMessage(enqueueError.error)}`,
    );
  }

  return {
    scheduled: true,
    delayedAttemptCount: nextDelayedAttemptCount,
    delayMs,
  };
};
