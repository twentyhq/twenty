import {
  WARM_UP_APPLICATION_JOB_NAME,
  type WarmUpApplicationJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-application.job-constants';
import { WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS } from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';

export const enqueueApplicationWarmUp = async ({
  messageQueueService,
  workspaceId,
  applicationId,
  applicationUniversalIdentifier,
}: WarmUpApplicationJobData & {
  messageQueueService: MessageQueueService;
  applicationUniversalIdentifier: string;
}): Promise<void> => {
  await messageQueueService.add<WarmUpApplicationJobData>(
    WARM_UP_APPLICATION_JOB_NAME,
    { workspaceId, applicationId },
    {
      ...WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
      id: `warm-up-application-${applicationId}`,
      workspaceId,
      applicationUniversalIdentifier,
    },
  );
};
