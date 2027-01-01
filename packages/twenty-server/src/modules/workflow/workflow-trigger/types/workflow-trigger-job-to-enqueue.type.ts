import { type QueueJobScope } from 'src/engine/core-modules/message-queue/drivers/interfaces/job-options.interface';
import { type WorkflowTriggerJobData } from 'src/modules/workflow/workflow-trigger/jobs/workflow-trigger.job';

export type WorkflowTriggerJobToEnqueue = {
  jobData: WorkflowTriggerJobData;
  jobScope: QueueJobScope;
  jobId?: string;
};
