import { type ScheduledRecallBotCancellation } from 'src/logic-functions/types/scheduled-recall-bot-cancellation.type';

export type ScheduledRecallBotCancellationPlan = {
  plannedCancellations: ScheduledRecallBotCancellation[];
  unplannedCallRecordingCount: number;
};
