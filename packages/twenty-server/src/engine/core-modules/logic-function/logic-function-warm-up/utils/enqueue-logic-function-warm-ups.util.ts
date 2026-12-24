import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';

export const enqueueLogicFunctionWarmUps = async ({
  messageQueueService,
  workspaceId,
  applicationId,
  applicationUniversalIdentifier,
  logicFunctionUniversalIdentifiers,
}: {
  messageQueueService: MessageQueueService;
  workspaceId: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
  logicFunctionUniversalIdentifiers: string[];
}): Promise<void> => {
  if (logicFunctionUniversalIdentifiers.length === 0) {
    return;
  }

  await messageQueueService.bulkAdd<WarmUpLogicFunctionJobData>(
    WARM_UP_LOGIC_FUNCTION_JOB_NAME,
    logicFunctionUniversalIdentifiers.map(
      (logicFunctionUniversalIdentifier) => ({
        data: { workspaceId, applicationId, logicFunctionUniversalIdentifier },
        workspaceId,
        applicationUniversalIdentifier,
      }),
    ),
    WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  );
};
