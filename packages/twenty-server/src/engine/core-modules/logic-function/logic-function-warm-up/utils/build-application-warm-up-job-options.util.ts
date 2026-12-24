import { type WarmUpApplicationJobData } from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-application.job-constants';
import { WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS } from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { type QueueJobOptions } from 'src/engine/core-modules/message-queue/drivers/interfaces/job-options.interface';

export const buildApplicationWarmUpJobOptions = ({
  workspaceId,
  applicationId,
  applicationUniversalIdentifier,
}: WarmUpApplicationJobData & {
  applicationUniversalIdentifier: string;
}): QueueJobOptions => ({
  ...WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  id: `warm-up-application-${applicationId}`,
  workspaceId,
  applicationUniversalIdentifier,
});
