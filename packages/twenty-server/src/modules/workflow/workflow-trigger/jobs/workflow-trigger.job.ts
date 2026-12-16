import { Logger, Scope } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { CoreWorkflowRunnerService } from 'src/modules/workflow/workflow-runner/services/core-workflow-runner.service';
import { buildCreatedByFromWorkflow } from 'src/engine/core-modules/actor/utils/build-created-by-from-workflow.util';

export type WorkflowTriggerJobData = {
  workspaceId: string;
  workflowId: string;
  coreWorkflowVersionId: string;
  payload: object;
};

@Processor({ queueName: MessageQueue.workflowQueue, scope: Scope.REQUEST })
export class WorkflowTriggerJob {
  private readonly logger = new Logger(WorkflowTriggerJob.name);
  constructor(
    private readonly coreWorkflowRunnerService: CoreWorkflowRunnerService,
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  @Process(WorkflowTriggerJob.name)
  async handle({
    workflowId,
    workspaceId,
    coreWorkflowVersionId,
    payload,
  }: WorkflowTriggerJobData): Promise<void> {
    const coreWorkflowVersion =
      await this.coreWorkflowTriggerService.findCoreVersionById(
        workspaceId,
        coreWorkflowVersionId,
      );

    if (!isDefined(coreWorkflowVersion)) {
      this.captureDroppedDispatch(
        `Core workflow version ${coreWorkflowVersionId} not found in workspace ${workspaceId}`,
      );
      return;
    }

    const droppedDispatchMessage = `Core workflow version ${coreWorkflowVersionId} does not belong to workflow ${workflowId} in workspace ${workspaceId}`;

    if (!isDefined(coreWorkflowVersion.coreWorkflowId)) {
      this.captureDroppedDispatch(droppedDispatchMessage);
      return;
    }

    const coreWorkflow =
      await this.coreWorkflowTriggerService.findCoreWorkflowById({
        workspaceId,
        coreWorkflowId: coreWorkflowVersion.coreWorkflowId,
      });

    if (
      !isDefined(coreWorkflow) ||
      (workflowId !== coreWorkflow.id &&
        workflowId !== coreWorkflow.workspaceWorkflowId)
    ) {
      this.captureDroppedDispatch(droppedDispatchMessage);
      return;
    }

    if (coreWorkflowVersion.status !== CoreWorkflowVersionStatus.ACTIVE) {
      return;
    }

    await this.coreWorkflowRunnerService.run({
      workspaceId,
      coreWorkflowVersionId,
      payload,
      source: buildCreatedByFromWorkflow({ workflow: coreWorkflow }),
    });
  }

  private captureDroppedDispatch(message: string): void {
    this.logger.error(message);
    this.exceptionHandlerService.captureExceptions([new Error(message)]);
  }
}
