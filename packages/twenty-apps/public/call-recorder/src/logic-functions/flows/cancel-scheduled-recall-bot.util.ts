import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  cancelRecallBotForCanceledCallRecording,
  type CancelRecallBotForCanceledCallRecordingOutcome,
} from 'src/logic-functions/flows/cancel-recall-bot-for-canceled-call-recording.util';
import { type ScheduledRecallBotCancellation } from 'src/logic-functions/types/scheduled-recall-bot-cancellation.type';

export type CancelScheduledRecallBotResult = {
  callRecordingId: string;
  outcome: CancelRecallBotForCanceledCallRecordingOutcome;
};

// A failed cancellation is left to the recording's follow-up instead of retried here.
export const cancelScheduledRecallBot = async ({
  client,
  scheduledRecallBotCancellation: { callRecordingId, externalBotId },
}: {
  client: CoreApiClient;
  scheduledRecallBotCancellation: ScheduledRecallBotCancellation;
}): Promise<CancelScheduledRecallBotResult> => {
  try {
    return {
      callRecordingId,
      outcome: await cancelRecallBotForCanceledCallRecording({
        client,
        callRecordingId,
        externalBotId,
      }),
    };
  } catch (error) {
    console.warn(
      `[call-recorder] failed to cancel the Recall bot of canceled call recording ${callRecordingId}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );

    return { callRecordingId, outcome: 'failed' };
  }
};
