import { type CoreApiClient } from 'twenty-client-sdk/core';

import { enqueueScheduledRecallBotCancellations } from 'src/logic-functions/data/enqueue-scheduled-recall-bot-cancellations.util';
import { findCanceledCallRecordingsWithBot } from 'src/logic-functions/data/find-canceled-call-recordings-with-bot.util';
import { prioritizeScheduledRecallBotCancellations } from 'src/logic-functions/domain/prioritize-scheduled-recall-bot-cancellations.util';
import { type PlanScheduledRecallBotCancellationsResult } from 'src/logic-functions/flows/plan-scheduled-recall-bot-cancellations-result.type';

export const planScheduledRecallBotCancellations = async ({
  client,
  now,
}: {
  client: Pick<CoreApiClient, 'query'>;
  now: Date;
}): Promise<PlanScheduledRecallBotCancellationsResult> => {
  const canceledCallRecordingBots =
    await findCanceledCallRecordingsWithBot(client);
  const { plannedCancellations, unplannedCallRecordingCount } =
    prioritizeScheduledRecallBotCancellations({
      canceledCallRecordingBots,
      now,
    });

  if (unplannedCallRecordingCount > 0) {
    console.warn(
      `[call-recorder] scheduled Recall bot cancellation left ${unplannedCallRecordingCount} of ${canceledCallRecordingBots.length} bots to their follow-ups`,
    );
  }

  return {
    canceledCallRecordingCount: canceledCallRecordingBots.length,
    unplannedCallRecordingCount,
    enqueuedCancellationCount:
      await enqueueScheduledRecallBotCancellations(plannedCancellations),
  };
};
