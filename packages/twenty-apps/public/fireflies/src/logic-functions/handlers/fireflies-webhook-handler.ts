import { isNonEmptyString } from '@sniptt/guards';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_JOB_RETRY_LIMIT } from 'src/logic-functions/constants/fireflies-job-retry-limit.constant';
import { type FirefliesSyncableField } from 'src/logic-functions/types/fireflies-syncable-field.type';
import { type FirefliesWebhookResult } from 'src/logic-functions/types/fireflies-webhook-payload.type';
import { getFirefliesApiKey } from 'src/logic-functions/utils/get-fireflies-api-key';

const TRANSCRIPT_READY_EVENT = 'meeting.transcribed';
const SUMMARY_READY_EVENT = 'meeting.summarized';

const FIELD_BY_EVENT: Record<string, FirefliesSyncableField> = {
  [TRANSCRIPT_READY_EVENT]: 'transcript',
  [SUMMARY_READY_EVENT]: 'summary',
};

export const firefliesWebhookHandler = async ({
  meetingId,
  eventType,
}: {
  meetingId?: string | null;
  eventType?: string | null;
}): Promise<FirefliesWebhookResult> => {
  if (!isNonEmptyString(meetingId)) {
    return { error: 'Webhook payload is missing meetingId' };
  }

  const field = isNonEmptyString(eventType)
    ? FIELD_BY_EVENT[eventType]
    : undefined;

  if (field === undefined) {
    return {
      skipped: true,
      reason: `Unsupported Fireflies Webhooks V2 event "${
        eventType ?? '<missing>'
      }"; expected "${TRANSCRIPT_READY_EVENT}" or "${SUMMARY_READY_EVENT}"`,
      meetingId,
    };
  }

  const apiKeyResult = getFirefliesApiKey();

  if (!apiKeyResult.success) {
    return { error: apiKeyResult.error, meetingId };
  }

  const { enqueued } = await enqueueJobs({
    logicFunctionUniversalIdentifier:
      FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: [{ payload: { meetingId, field } }],
    retryLimit: FIREFLIES_JOB_RETRY_LIMIT,
  });

  // Throwing answers 500, so Fireflies redelivers.
  if (!enqueued) {
    throw new Error('Failed to enqueue the Fireflies webhook event');
  }

  return { action: 'enqueued', field, meetingId };
};
