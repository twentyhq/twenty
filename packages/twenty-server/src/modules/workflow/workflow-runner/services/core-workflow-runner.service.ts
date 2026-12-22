import { Injectable, Logger } from '@nestjs/common';

import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { BillingUsageService } from 'src/engine/core-modules/billing/services/billing-usage.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueException } from 'src/engine/core-modules/message-queue/message-queue.exception';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { type WorkflowRunLimit } from 'src/modules/workflow/common/types/workflow-run-identity.type';
import { WorkflowRunIdentityService } from 'src/modules/workflow/workflow-executor/services/workflow-run-identity.service';
import { buildWorkflowRunCreatedBy } from 'src/modules/workflow/workflow-executor/utils/build-workflow-run-created-by.util';
import {
  WorkflowRunException,
  WorkflowRunExceptionCode,
} from 'src/modules/workflow/workflow-runner/exceptions/workflow-run.exception';
import { RunWorkflowJob } from 'src/modules/workflow/workflow-runner/jobs/run-workflow.job';
import { type RunWorkflowJobData } from 'src/modules/workflow/workflow-runner/types/run-workflow-job-data.type';
import { buildRunWorkflowJobOptions } from 'src/modules/workflow/workflow-runner/utils/build-run-workflow-job-options.util';
import { WorkflowRunJobScopeWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run-job-scope.workspace-service';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';

@Injectable()
export class CoreWorkflowRunnerService {
  private readonly logger = new Logger(CoreWorkflowRunnerService.name);

  constructor(
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly billingUsageService: BillingUsageService,
    private readonly workflowRunJobScopeWorkspaceService: WorkflowRunJobScopeWorkspaceService,
    private readonly workflowRunIdentityService: WorkflowRunIdentityService,
    @InjectMessageQueue(MessageQueue.workflowQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  async run({
    workspaceId,
    coreWorkflowVersionId,
    payload,
    source,
    limits = [],
    workflowRunId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
    payload: object;
    source: ActorMetadata;
    limits?: WorkflowRunLimit[];
    workflowRunId?: string;
  }) {
    const { workflow, workflowVersion, trigger, steps } =
      await this.resolveRunDefinition({ workspaceId, coreWorkflowVersionId });

    const subscriptionInactiveReason =
      await this.billingUsageService.getSubscriptionInactiveReason(workspaceId);

    if (isDefined(subscriptionInactiveReason)) {
      this.logger.log(
        `Cannot execute billed function for this workspace: ${subscriptionInactiveReason}`,
      );
    }

    const createdBy = buildWorkflowRunCreatedBy({
      source,
      workflowApplicationId: workflow.applicationId,
    });
    const createdWorkflowRunId =
      await this.workflowRunWorkspaceService.createCoreWorkflowRun({
        coreWorkflowId: workflow.id,
        coreWorkflowVersionId: workflowVersion.id,
        workflowName: workflow.name,
        trigger,
        steps,
        createdBy,
        identity: {
          authority:
            await this.workflowRunIdentityService.resolveAuthorityOrThrow({
              workspaceId,
              workflow,
              createdBy,
            }),
          limits,
        },
        workflowRunId,
        status: WorkflowRunStatus.ENQUEUED,
        triggerPayload: payload,
        workspaceId,
      });

    try {
      await this.messageQueueService.add<RunWorkflowJobData>(
        RunWorkflowJob.name,
        { workflowRunId: createdWorkflowRunId, workspaceId },
        buildRunWorkflowJobOptions({
          workflowRunId: createdWorkflowRunId,
          scope:
            await this.workflowRunJobScopeWorkspaceService.resolveForCoreWorkflow(
              { workspaceId, coreWorkflowId: workflow.id },
            ),
        }),
      );
    } catch (error) {
      if (!(error instanceof MessageQueueException)) {
        throw error;
      }

      await this.workflowRunWorkspaceService.endWorkflowRun({
        workflowRunId: createdWorkflowRunId,
        workspaceId,
        status: WorkflowRunStatus.FAILED,
        error: error.message,
      });
    }

    return { workflowRunId: createdWorkflowRunId };
  }

  async createFailedRun({
    workspaceId,
    coreWorkflowVersionId,
    payload,
    source,
    error,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
    payload: object;
    source: ActorMetadata;
    error: string;
  }): Promise<string> {
    const { workflow, workflowVersion, trigger, steps } =
      await this.resolveRunDefinition({ workspaceId, coreWorkflowVersionId });

    const createdBy = buildWorkflowRunCreatedBy({
      source,
      workflowApplicationId: workflow.applicationId,
    });

    return this.workflowRunWorkspaceService.createCoreWorkflowRun({
      coreWorkflowId: workflow.id,
      coreWorkflowVersionId: workflowVersion.id,
      workflowName: workflow.name,
      trigger,
      steps,
      createdBy,
      identity: {
        authority:
          await this.workflowRunIdentityService.resolveAuthorityOrThrow({
            workspaceId,
            workflow,
            createdBy,
          }),
        limits: [],
      },
      status: WorkflowRunStatus.FAILED,
      triggerPayload: payload,
      error,
      workspaceId,
      shouldSkipEventEmission: true,
    });
  }

  private async resolveRunDefinition({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }) {
    const workflowVersion =
      await this.coreWorkflowTriggerService.findCoreVersionById(
        workspaceId,
        coreWorkflowVersionId,
      );

    if (
      !isDefined(workflowVersion) ||
      !isDefined(workflowVersion.coreWorkflowId) ||
      !isDefined(workflowVersion.triggers?.[0]) ||
      !isDefined(workflowVersion.steps)
    ) {
      throw new WorkflowRunException(
        'Core workflow version is missing its execution definition',
        WorkflowRunExceptionCode.WORKFLOW_RUN_INVALID,
      );
    }

    const workflow = await this.coreWorkflowTriggerService.findCoreWorkflowById(
      { workspaceId, coreWorkflowId: workflowVersion.coreWorkflowId },
    );

    if (!isDefined(workflow)) {
      throw new WorkflowRunException(
        'Core workflow not found',
        WorkflowRunExceptionCode.WORKFLOW_RUN_INVALID,
      );
    }

    return {
      workflow,
      workflowVersion,
      trigger: workflowVersion.triggers[0],
      steps: workflowVersion.steps,
    };
  }
}
