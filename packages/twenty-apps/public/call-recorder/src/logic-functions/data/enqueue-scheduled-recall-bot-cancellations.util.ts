import { CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL } from 'src/logic-functions/constants/max-payloads-per-enqueue-jobs-call';
import { SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER } from 'src/logic-functions/constants/scheduled-recall-bot-cancellation-job-limiter';
import { enqueueLogicFunctionJobs } from 'src/logic-functions/data/enqueue-logic-function-jobs.util';
import { type ScheduledRecallBotCancellation } from 'src/logic-functions/types/scheduled-recall-bot-cancellation.type';
import { getBatches } from 'src/logic-functions/utils/get-batches.util';

// Returns how many cancellations were enqueued; follow-ups cancel the rest.
export const enqueueScheduledRecallBotCancellations = async (
  scheduledRecallBotCancellations: ScheduledRecallBotCancellation[],
): Promise<number> => {
  let enqueuedCancellationCount = 0;

  for (const cancellationBatch of getBatches(
    scheduledRecallBotCancellations,
    MAX_PAYLOADS_PER_ENQUEUE_JOBS_CALL,
  )) {
    try {
      await enqueueLogicFunctionJobs({
        logicFunctionUniversalIdentifier:
          CANCEL_SCHEDULED_RECALL_BOTS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        payloads: cancellationBatch,
        limiter: SCHEDULED_RECALL_BOT_CANCELLATION_JOB_LIMITER,
      });
    } catch (error) {
      if (enqueuedCancellationCount === 0) {
        throw error;
      }

      console.warn(
        `[call-recorder] scheduled Recall bot cancellation enqueued ${enqueuedCancellationCount} of ${scheduledRecallBotCancellations.length} bots; their follow-ups cancel the rest: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return enqueuedCancellationCount;
    }

    enqueuedCancellationCount += cancellationBatch.length;
  }

  return enqueuedCancellationCount;
};
