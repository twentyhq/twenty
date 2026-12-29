import { Injectable, Logger } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import {
  type QueueJobOptions,
  type QueueJobSettings,
} from 'src/engine/core-modules/message-queue/drivers/interfaces/job-options.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueException } from 'src/engine/core-modules/message-queue/message-queue.exception';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { CoreWorkflowRunnerService } from 'src/modules/workflow/workflow-runner/services/core-workflow-runner.service';
import {
  WorkflowTriggerJob,
  type WorkflowTriggerJobData,
} from 'src/modules/workflow/workflow-trigger/jobs/workflow-trigger.job';
import {
  WorkflowTriggerException,
  WorkflowTriggerExceptionCode,
} from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';
import { type WorkflowTriggerJobToEnqueue } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger-job-to-enqueue.type';
import { buildWorkflowTriggerRefusalError } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-trigger-refusal-error.util';

@Injectable()
export class WorkflowTriggerDispatchWorkspaceService {
  private readonly logger = new Logger(
    WorkflowTriggerDispatchWorkspaceService.name,
  );

  constructor(
    @InjectMessageQueue(MessageQueue.workflowQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly coreWorkflowRunnerService: CoreWorkflowRunnerService,
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  async enqueueTriggerOrFailRun({
    jobData,
    jobOptions,
  }: {
    jobData: WorkflowTriggerJobData;
    jobOptions: QueueJobOptions;
  }): Promise<boolean> {
    return this.enqueueOrFailRun({
      jobData,
      enqueue: async () => {
        await this.messageQueueService.add<WorkflowTriggerJobData>(
          WorkflowTriggerJob.name,
          jobData,
          jobOptions,
        );
      },
    });
  }

  async enqueueTriggersOrFailRuns({
    jobs,
    jobSettings,
  }: {
    jobs: WorkflowTriggerJobToEnqueue[];
    jobSettings: QueueJobSettings;
  }): Promise<void> {
    if (!isNonEmptyArray(jobs)) {
      return;
    }

    try {
      await this.bulkAddTriggers({ jobs, jobSettings });
    } catch (error) {
      if (!(error instanceof MessageQueueException)) {
        throw error;
      }

      // A refused bulk admits no job, so retry one by one to start every trigger that still fits.
      // Still in bulk, as add() suffixes the job id that keeps a retried dispatch from starting a run twice
      for (const job of jobs) {
        await this.enqueueOrFailRun({
          jobData: job.jobData,
          enqueue: () => this.bulkAddTriggers({ jobs: [job], jobSettings }),
        });
      }
    }
  }

  private async bulkAddTriggers({
    jobs,
    jobSettings,
  }: {
    jobs: WorkflowTriggerJobToEnqueue[];
    jobSettings: QueueJobSettings;
  }): Promise<void> {
    await this.messageQueueService.bulkAdd<WorkflowTriggerJobData>(
      WorkflowTriggerJob.name,
      jobs.map(({ jobData, jobScope, jobId }) => ({
        data: jobData,
        jobId,
        ...jobScope,
      })),
      jobSettings,
    );
  }

  private async enqueueOrFailRun({
    jobData,
    enqueue,
  }: {
    jobData: WorkflowTriggerJobData;
    enqueue: () => Promise<void>;
  }): Promise<boolean> {
    try {
      await enqueue();

      return true;
    } catch (error) {
      if (!(error instanceof MessageQueueException)) {
        throw error;
      }

      await this.recordRefusedDispatch({ jobData, exception: error });

      return false;
    }
  }

  private async recordRefusedDispatch({
    jobData,
    exception,
  }: {
    jobData: WorkflowTriggerJobData;
    exception: MessageQueueException;
  }): Promise<void> {
    const { workspaceId, workflowId, coreWorkflowVersionId } = jobData;

    try {
      const coreWorkflow =
        await this.coreWorkflowTriggerService.findCoreWorkflowById({
          workspaceId,
          coreWorkflowId: workflowId,
        });

      if (!isDefined(coreWorkflow)) {
        throw new WorkflowTriggerException(
          `No core workflow version found for workflow ${workflowId}`,
          WorkflowTriggerExceptionCode.NOT_FOUND,
        );
      }

      await this.coreWorkflowRunnerService.createFailedRun({
        workspaceId,
        coreWorkflowVersionId,
        payload: jobData.payload,
        source: buildCreatedByFromWorkflow({ workflow: coreWorkflow }),
        error: buildWorkflowTriggerRefusalError(exception),
      });
    } catch (recordError) {
      const message = `Failed to record the refused trigger dispatch of workflow ${workflowId} in workspace ${workspaceId} (${exception.code}): ${
        recordError instanceof Error ? recordError.message : String(recordError)
      }`;

      this.logger.error(message);
      this.exceptionHandlerService.captureExceptions([new Error(message)], {
        workspace: { id: workspaceId },
      });
    }
  }
}
