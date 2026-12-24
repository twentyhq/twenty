import { CoreApiClient } from 'twenty-client-sdk/core';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_BATCH_MAX_REQUEUE_ATTEMPTS } from 'src/logic-functions/constants/fireflies-batch-max-requeue-attempts.constant';
import { FIREFLIES_BACKFILL_BATCH_SIZE } from 'src/logic-functions/constants/fireflies-backfill-batch-size.constant';
import { enqueueFirefliesBackfillBatchJobsOrThrow } from 'src/logic-functions/data/enqueue-fireflies-backfill-batch-jobs-or-throw.util';
import { requeueRateLimitedFirefliesJobOrThrow } from 'src/logic-functions/data/requeue-rate-limited-fireflies-job-or-throw.util';
import { importMissingFirefliesCalls } from 'src/logic-functions/flows/import-missing-fireflies-calls.util';
import { firefliesBackfillBatchPayloadSchema } from 'src/logic-functions/schemas/fireflies-backfill-batch-payload.schema';
import { type ImportMissingFirefliesCallsResult } from 'src/logic-functions/types/import-missing-fireflies-calls-result.type';
import { createFetchWithRateLimitRetry } from 'src/logic-functions/utils/create-fetch-with-rate-limit-retry.util';
import { getFirefliesApiKey } from 'src/logic-functions/utils/get-fireflies-api-key';

export const firefliesBackfillBatchHandler = async (
  payload: unknown,
): Promise<
  ImportMissingFirefliesCallsResult | { status: 'rejoined-queue' }
> => {
  const payloadParseResult =
    firefliesBackfillBatchPayloadSchema.safeParse(payload);

  if (!payloadParseResult.success) {
    throw new Error(
      `Fireflies backfill batch requires 1 to ${FIREFLIES_BACKFILL_BATCH_SIZE} non-empty transcript ids`,
    );
  }

  const {
    transcriptIds,
    requeueAttempt = 0,
    isWaitingForRateLimit = false,
  } = payloadParseResult.data;

  // Batches blocked together wake together, so each goes back through the limiter first.
  if (isWaitingForRateLimit) {
    try {
      await enqueueFirefliesBackfillBatchJobsOrThrow({
        payloads: [{ transcriptIds, requeueAttempt }],
      });
    } catch (error) {
      throw Object.assign(
        new RetryableLogicFunctionError(
          'Failed to put a Fireflies backfill batch back in the queue',
        ),
        { cause: error },
      );
    }

    return { status: 'rejoined-queue' };
  }

  const apiKeyResult = getFirefliesApiKey();

  if (!apiKeyResult.success) {
    throw new Error(apiKeyResult.error);
  }

  const importMissingFirefliesCallsResult = await importMissingFirefliesCalls({
    apiKey: apiKeyResult.apiKey,
    coreApiClient: new CoreApiClient({
      fetch: createFetchWithRateLimitRetry(),
    }),
    transcriptIds,
  });

  console.log('[fireflies] Backfill batch processed', {
    importedCallCount: importMissingFirefliesCallsResult.importedCallCount,
    erroredCallCount: importMissingFirefliesCallsResult.erroredCallCount,
    skippedCallCount: importMissingFirefliesCallsResult.skippedCallCount,
  });

  if (importMissingFirefliesCallsResult.status === 'rate-limited') {
    await requeueRateLimitedFirefliesJobOrThrow({
      logicFunctionUniversalIdentifier:
        FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      payload: {
        transcriptIds: importMissingFirefliesCallsResult.remainingTranscriptIds,
        isWaitingForRateLimit: true,
      },
      requeueAttempt,
      maxRequeueAttempts: FIREFLIES_BATCH_MAX_REQUEUE_ATTEMPTS,
      retryAfterMilliseconds:
        importMissingFirefliesCallsResult.retryAfterMilliseconds,
    });
  }

  if (importMissingFirefliesCallsResult.status === 'retryable-error') {
    throw new RetryableLogicFunctionError(
      'Fireflies backfill batch hit a transient Fireflies API error; failing the job so the queue retries it',
    );
  }

  return importMissingFirefliesCallsResult;
};
