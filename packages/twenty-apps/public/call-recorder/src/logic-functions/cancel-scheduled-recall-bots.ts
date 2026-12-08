import { isArray, isUndefined } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';

import { CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { enqueueScheduledRecallBotCancellations } from 'src/logic-functions/data/enqueue-scheduled-recall-bot-cancellations.util';
import {
  cancelScheduledRecallBot,
  type CancelScheduledRecallBotResult,
} from 'src/logic-functions/flows/cancel-scheduled-recall-bot.util';
import { type PlanScheduledRecallBotCancellationsResult } from 'src/logic-functions/flows/plan-scheduled-recall-bot-cancellations-result.type';
import { planScheduledRecallBotCancellations } from 'src/logic-functions/flows/plan-scheduled-recall-bot-cancellations.util';
import { type ScheduledRecallBotCancellation } from 'src/logic-functions/types/scheduled-recall-bot-cancellation.type';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { buildRetryableStepFailure } from 'src/logic-functions/utils/build-step-failure.util';
import { createCoreApiClientRunningAsApplication } from 'src/logic-functions/utils/create-core-api-client-running-as-application.util';
import { getString } from 'src/logic-functions/utils/get-string.util';

export const cancelScheduledRecallBotsHandler = async (
  payload: unknown,
): Promise<
  | CancelScheduledRecallBotResult
  | PlanScheduledRecallBotCancellationsResult
  | { requeuedCancellationCount: number }
  | { status: 'skipped'; reason: string }
> => {
  const body = asRecord(payload);

  if (
    !isUndefined(body?.callRecordingId) ||
    !isUndefined(body?.externalBotId)
  ) {
    const scheduledRecallBotCancellation =
      parseScheduledRecallBotCancellation(body);

    if (isUndefined(scheduledRecallBotCancellation)) {
      return {
        status: 'skipped',
        reason: 'cancellation without a call recording id or bot id',
      };
    }

    return cancelScheduledRecallBot({
      client: createCoreApiClientRunningAsApplication(),
      scheduledRecallBotCancellation,
    });
  }

  // Jobs queued before one bot per job still carry a whole batch.
  if (isArray(body?.scheduledRecallBotCancellations)) {
    const batchedCancellations: unknown[] =
      body.scheduledRecallBotCancellations;
    const scheduledRecallBotCancellations = batchedCancellations.flatMap(
      (batchedCancellation) => {
        const scheduledRecallBotCancellation =
          parseScheduledRecallBotCancellation(asRecord(batchedCancellation));

        return isUndefined(scheduledRecallBotCancellation)
          ? []
          : [scheduledRecallBotCancellation];
      },
    );
    const malformedCancellationCount =
      batchedCancellations.length - scheduledRecallBotCancellations.length;

    if (malformedCancellationCount > 0) {
      console.warn(
        `[call-recorder] scheduled Recall bot cancellation ignored ${malformedCancellationCount} of ${batchedCancellations.length} entries without a call recording id or bot id`,
      );
    }

    return {
      requeuedCancellationCount: await enqueueScheduledRecallBotCancellations(
        scheduledRecallBotCancellations,
      ),
    };
  }

  try {
    return await planScheduledRecallBotCancellations({
      client: createCoreApiClientRunningAsApplication(),
      now: new Date(),
    });
  } catch (error) {
    throw buildRetryableStepFailure(
      'scheduled Recall bot cancellation planning',
      error,
    );
  }
};

const parseScheduledRecallBotCancellation = (
  record: Record<string, unknown> | undefined,
): ScheduledRecallBotCancellation | undefined => {
  const callRecordingId = getString(record?.callRecordingId);
  const externalBotId = getString(record?.externalBotId);

  return isUndefined(callRecordingId) || isUndefined(externalBotId)
    ? undefined
    : { callRecordingId, externalBotId };
};

export default defineLogicFunction({
  universalIdentifier:
    CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'cancel-scheduled-recall-bots',
  description:
    'Cancels the Recall bots of canceled recording requests, soonest meeting first, one bot per job.',
  timeoutSeconds: 900,
  handler: cancelScheduledRecallBotsHandler,
});
