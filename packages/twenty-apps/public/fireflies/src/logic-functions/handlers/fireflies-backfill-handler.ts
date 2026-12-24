import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_OUTCOME } from 'src/constants/fireflies-backfill-outcome.constant';
import { FIREFLIES_BACKFILL_WORKER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_BACKFILL_BATCH_SIZE } from 'src/logic-functions/constants/fireflies-backfill-batch-size.constant';
import { FIREFLIES_MAX_REQUEUE_ATTEMPTS } from 'src/logic-functions/constants/fireflies-max-requeue-attempts.constant';
import { enqueueFirefliesBackfillBatches } from 'src/logic-functions/data/enqueue-fireflies-backfill-batches.util';
import { requeueRateLimitedFirefliesJobOrThrow } from 'src/logic-functions/data/requeue-rate-limited-fireflies-job-or-throw.util';
import { type FirefliesBackfillResult } from 'src/logic-functions/types/fireflies-backfill-result.type';
import { buildFirefliesBackfillWindow } from 'src/logic-functions/utils/build-fireflies-backfill-window.util';
import { getFirefliesApiKey } from 'src/logic-functions/utils/get-fireflies-api-key';
import { isRetryableFirefliesApiStatus } from 'src/logic-functions/utils/is-retryable-fireflies-api-status.util';
import { listFirefliesTranscriptIds } from 'src/logic-functions/utils/list-fireflies-transcript-ids.util';
import { chunkIntoBatches } from 'src/utils/chunk-into-batches.util';
import { isDefined } from 'src/utils/is-defined';

export const firefliesBackfillHandler = async ({
  windowDays,
  requestedAtMilliseconds = Date.now(),
  requeueAttempt = 0,
}: {
  windowDays: number;
  requestedAtMilliseconds?: number;
  requeueAttempt?: number;
}): Promise<FirefliesBackfillResult> => {
  const apiKeyResult = getFirefliesApiKey();

  if (!apiKeyResult.success) {
    return {
      outcome: FIREFLIES_BACKFILL_OUTCOME.NOT_CONFIGURED,
      error: apiKeyResult.error,
    };
  }

  const { fromDate, toDate } = buildFirefliesBackfillWindow({
    windowDays,
    nowMilliseconds: requestedAtMilliseconds,
  });

  const listFirefliesTranscriptIdsResult = await listFirefliesTranscriptIds({
    apiKey: apiKeyResult.apiKey,
    fromDate,
    toDate,
  });

  if (!listFirefliesTranscriptIdsResult.ok) {
    const { status, errorMessage, retryAfterMilliseconds } =
      listFirefliesTranscriptIdsResult;

    if (isDefined(retryAfterMilliseconds)) {
      await requeueRateLimitedFirefliesJobOrThrow({
        logicFunctionUniversalIdentifier:
          FIREFLIES_BACKFILL_WORKER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        payload: { days: windowDays, requestedAtMilliseconds },
        requeueAttempt,
        maxRequeueAttempts: FIREFLIES_MAX_REQUEUE_ATTEMPTS,
        retryAfterMilliseconds,
      });

      return { outcome: FIREFLIES_BACKFILL_OUTCOME.REQUEUED };
    }

    const message = `Fireflies backfill listing failed: ${errorMessage}`;

    throw isRetryableFirefliesApiStatus(status)
      ? new RetryableLogicFunctionError(message)
      : new Error(message);
  }

  const transcriptIdBatches = chunkIntoBatches(
    listFirefliesTranscriptIdsResult.transcriptIds,
    FIREFLIES_BACKFILL_BATCH_SIZE,
  );
  await enqueueFirefliesBackfillBatches({ transcriptIdBatches });

  return {
    outcome: FIREFLIES_BACKFILL_OUTCOME.COMPLETED,
    fromDate,
    toDate,
    transcriptCount: listFirefliesTranscriptIdsResult.transcriptIds.length,
    batchCount: transcriptIdBatches.length,
    enqueuedBatchCount: transcriptIdBatches.length,
  };
};
