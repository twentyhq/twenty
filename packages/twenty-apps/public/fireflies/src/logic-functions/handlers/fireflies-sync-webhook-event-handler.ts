import { CoreApiClient } from 'twenty-client-sdk/core';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_MAX_REQUEUE_ATTEMPTS } from 'src/logic-functions/constants/fireflies-max-requeue-attempts.constant';
import { findCallRecordingFieldStatesOrThrow } from 'src/logic-functions/data/find-call-recording-field-states-or-throw.util';
import { requeueRateLimitedFirefliesJobOrThrow } from 'src/logic-functions/data/requeue-rate-limited-fireflies-job-or-throw.util';
import { firefliesWebhookEventJobPayloadSchema } from 'src/logic-functions/schemas/fireflies-webhook-event-job-payload.schema';
import { type FirefliesWebhookEventJobResult } from 'src/logic-functions/types/fireflies-webhook-event-job-result.type';
import { computeCallRecordingIdForFirefliesMeeting } from 'src/logic-functions/utils/compute-call-recording-id-for-fireflies-meeting';
import { createFetchWithRateLimitRetry } from 'src/logic-functions/utils/create-fetch-with-rate-limit-retry.util';
import { getFirefliesApiKey } from 'src/logic-functions/utils/get-fireflies-api-key';
import { isRetryableFirefliesApiStatus } from 'src/logic-functions/utils/is-retryable-fireflies-api-status.util';
import { syncFirefliesCallToCallRecording } from 'src/logic-functions/utils/sync-fireflies-call-to-call-recording.util';
import { isDefined } from 'src/utils/is-defined';

export const firefliesSyncWebhookEventHandler = async (
  payload: unknown,
): Promise<FirefliesWebhookEventJobResult> => {
  const {
    meetingId,
    field,
    requeueAttempt = 0,
  } = firefliesWebhookEventJobPayloadSchema.parse(payload);
  const apiKeyResult = getFirefliesApiKey();

  if (!apiKeyResult.success) {
    throw new Error(apiKeyResult.error);
  }

  const coreApiClient = new CoreApiClient({
    fetch: createFetchWithRateLimitRetry(),
  });
  const callRecordingId = computeCallRecordingIdForFirefliesMeeting(meetingId);
  const callRecordingFieldStates = await findCallRecordingFieldStatesOrThrow({
    coreApiClient,
    callRecordingIds: [callRecordingId],
  });
  const syncResult = await syncFirefliesCallToCallRecording({
    apiKey: apiKeyResult.apiKey,
    coreApiClient,
    transcriptId: meetingId,
    field,
    callRecordingFieldState: callRecordingFieldStates.get(callRecordingId),
  });

  if (syncResult.status !== 'error') {
    return syncResult;
  }

  if (isDefined(syncResult.retryAfterMilliseconds)) {
    await requeueRateLimitedFirefliesJobOrThrow({
      logicFunctionUniversalIdentifier:
        FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      payload: { meetingId, field },
      requeueAttempt,
      maxRequeueAttempts: FIREFLIES_MAX_REQUEUE_ATTEMPTS,
      retryAfterMilliseconds: syncResult.retryAfterMilliseconds,
    });

    return { status: 'requeued' };
  }

  // A missing status is a failed Twenty write.
  if (
    !isDefined(syncResult.httpStatus) ||
    isRetryableFirefliesApiStatus(syncResult.httpStatus)
  ) {
    throw new RetryableLogicFunctionError(syncResult.error);
  }

  throw new Error(syncResult.error);
};
