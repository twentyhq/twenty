import { Injectable, Logger } from '@nestjs/common';

import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { StepStatus, type WorkflowRunStepInfo } from 'twenty-shared/workflow';
import { v4 } from 'uuid';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WithLock } from 'src/engine/core-modules/cache-lock/with-lock.decorator';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { RecordPositionService } from 'src/engine/core-modules/record-position/services/record-position.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import {
  WorkflowRunStatus,
  type WorkflowRunState,
  type WorkflowRunWorkspaceEntity,
} from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { setAllIteratorsStepInfosAsStopped } from 'src/modules/workflow/common/utils/set-all-iterators-step-infos-as-stopped.util';
import { type WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { getStepRetryAttempt } from 'src/modules/workflow/workflow-executor/utils/get-step-retry-attempt.util';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { WorkflowStepWaitWorkspaceService } from 'src/modules/workflow/workflow-wait/services/workflow-step-wait.workspace-service';
import {
  WorkflowRunException,
  WorkflowRunExceptionCode,
} from 'src/modules/workflow/workflow-runner/exceptions/workflow-run.exception';

@Injectable()
export class WorkflowRunWorkspaceService {
  private readonly logger = new Logger(WorkflowRunWorkspaceService.name);

  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly recordPositionService: RecordPositionService,
    private readonly metricsService: MetricsService,
    private readonly workflowStepWaitWorkspaceService: WorkflowStepWaitWorkspaceService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
  ) {}

  async createCoreWorkflowRun({
    coreWorkflowId,
    coreWorkflowVersionId,
    workflowName,
    trigger,
    steps,
    createdBy,
    identity,
    workflowRunId,
    status,
    triggerPayload,
    error,
    workspaceId,
    shouldSkipEventEmission = false,
  }: {
    coreWorkflowId: string;
    coreWorkflowVersionId: string;
    workflowName: string | null;
    trigger: WorkflowTrigger;
    steps: WorkflowAction[];
    createdBy: ActorMetadata;
    identity: RunIdentity | null;
    status: WorkflowRunStatus.ENQUEUED | WorkflowRunStatus.FAILED;
    triggerPayload: object;
    workflowRunId?: string;
    error?: string;
    workspaceId: string;
    shouldSkipEventEmission?: boolean;
  }) {
    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workflowRunRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkflowRunWorkspaceEntity>(
          'workflowRun',
          { shouldSkipEventEmission },
        );
      const position = await this.recordPositionService.buildRecordPosition({
        value: 'first',
        objectMetadata: { isCustom: false, nameSingular: 'workflowRun' },
        workspaceId,
      });
      const lastWorkflowRun = await workflowRunRepository.findOne({
        where: { coreWorkflowId },
        order: { createdAt: 'DESC' },
      });
      const workflowRunCountMatch = lastWorkflowRun?.name?.match(/#(\d+)/);
      const workflowRunCount = workflowRunCountMatch
        ? parseInt(workflowRunCountMatch[1], 10)
        : 0;
      const id = workflowRunId ?? v4();

      await workflowRunRepository.insert({
        id,
        name: `#${workflowRunCount + 1} - ${workflowName ?? 'Workflow'}`,
        coreWorkflowId,
        coreWorkflowVersionId,
        createdBy,
        status,
        position,
        state: this.getInitState({
          workflowVersion: { trigger, steps },
          triggerPayload,
          identity,
          error,
        }),
        enqueuedAt: status === WorkflowRunStatus.ENQUEUED ? new Date() : null,
      });

      return id;
    }, authContext);
  }

  @WithLock('workflowRunId')
  async startWorkflowRun({
    workflowRunId,
    workspaceId,
  }: {
    workflowRunId: string;
    workspaceId: string;
  }) {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    if (workflowRunToUpdate.status !== WorkflowRunStatus.ENQUEUED) {
      throw new WorkflowRunException(
        'Workflow run is not enqueued',
        WorkflowRunExceptionCode.INVALID_OPERATION,
      );
    }

    const partialUpdate = {
      status: WorkflowRunStatus.RUNNING,
      startedAt: new Date().toISOString(),
      state: {
        ...workflowRunToUpdate.state,
        stepInfos: {
          ...workflowRunToUpdate.state?.stepInfos,
          trigger: {
            result: {},
            ...workflowRunToUpdate.state?.stepInfos.trigger,
            status: StepStatus.SUCCESS,
          },
        },
      },
    };

    await this.updateWorkflowRun({ workflowRunId, workspaceId, partialUpdate });
  }

  @WithLock('workflowRunId')
  async endWorkflowRun({
    workflowRunId,
    workspaceId,
    status,
    error,
    isSystemError,
  }: {
    workflowRunId: string;
    workspaceId: string;
    status: Extract<WorkflowRunStatus, 'COMPLETED' | 'FAILED' | 'STOPPED'>;
    error?: string;
    isSystemError?: boolean;
  }) {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    let updatedStepInfos = {};

    updatedStepInfos = this.markRunningStepsAsFailed({
      stepInfosToUpdate: workflowRunToUpdate.state?.stepInfos ?? {},
    });

    const partialUpdate = {
      status,
      endedAt: new Date().toISOString(),
      state: {
        ...workflowRunToUpdate.state,
        workflowRunError: error,
        stepInfos: updatedStepInfos,
      },
    };

    await this.updateWorkflowRun({ workflowRunId, workspaceId, partialUpdate });

    // the run is already over and its waits find nothing to resume, so a failure must not stop the cleanup below
    await this.workflowStepWaitWorkspaceService
      .cancelRunWaits({ workspaceId, workflowRunId })
      .catch((error: unknown) => {
        this.logger.error(
          `Failed to cancel the waits of workflow run ${workflowRunId} in workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      });

    // An ended run cannot consume answers or agent outcomes, so drop the runs its steps wait on and
    // close the calls they wait on. Best effort: a failure only leaves a call that looks waiting.
    await this.agentRunSuspensionService
      .releaseForCaller({
        workspaceId,
        caller: { type: 'WORKFLOW_STEP', ref: { workflowRunId } },
      })
      .catch((error: unknown) => {
        this.logger.error(
          `Failed to close the conversations of workflow run ${workflowRunId} in workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      });

    const metricKey =
      status === WorkflowRunStatus.COMPLETED
        ? MetricsKeys.WorkflowRunCompleted
        : status === WorkflowRunStatus.STOPPED
          ? MetricsKeys.WorkflowRunStopped
          : MetricsKeys.WorkflowRunFailed;

    await this.metricsService.incrementCounterForEvent({
      key: metricKey,
      eventId: workflowRunId,
    });

    if (isSystemError) {
      await this.metricsService.incrementCounterForEvent({
        key: MetricsKeys.WorkflowRunSystemError,
        eventId: workflowRunId,
        debugLog: `[Workflow Run System Error] Workflow run ${workflowRunId} in workspace ${workspaceId} ended with system error`,
      });
    }
  }

  @WithLock('workflowRunId')
  async updateWorkflowRunStepInfo({
    stepId,
    stepInfo,
    workflowRunId,
    workspaceId,
  }: {
    stepId: string;
    stepInfo: WorkflowRunStepInfo;
    workflowRunId: string;
    workspaceId: string;
  }) {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    const partialUpdate = {
      state: {
        ...workflowRunToUpdate.state,
        stepInfos: {
          ...workflowRunToUpdate.state?.stepInfos,
          [stepId]: {
            ...workflowRunToUpdate.state?.stepInfos[stepId],
            result: stepInfo?.result,
            error: stepInfo?.error,
            status: stepInfo.status,
            wait: stepInfo?.wait,
          },
        },
      },
    };

    await this.updateWorkflowRun({ workflowRunId, workspaceId, partialUpdate });
  }

  @WithLock('workflowRunId')
  async moveStepToRetry({
    stepId,
    error,
    workflowRunId,
    workspaceId,
  }: {
    stepId: string;
    error: string;
    workflowRunId: string;
    workspaceId: string;
  }) {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    const currentStepInfo = workflowRunToUpdate.state?.stepInfos?.[stepId];

    await this.updateWorkflowRun({
      workflowRunId,
      workspaceId,
      partialUpdate: {
        state: {
          ...workflowRunToUpdate.state,
          stepInfos: {
            ...workflowRunToUpdate.state?.stepInfos,
            [stepId]: {
              ...currentStepInfo,
              status: StepStatus.PENDING,
              error,
              history: [
                ...(currentStepInfo?.history ?? []),
                {
                  status: StepStatus.FAILED,
                  error,
                  retryAttempt:
                    getStepRetryAttempt({ stepInfo: currentStepInfo }) + 1,
                },
              ],
            },
          },
        },
      },
    });
  }

  @WithLock('workflowRunId')
  async updateWorkflowRunStepInfos({
    stepInfos,
    workflowRunId,
    workspaceId,
  }: {
    stepInfos: Record<string, WorkflowRunStepInfo>;
    workflowRunId: string;
    workspaceId: string;
  }) {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    const existingStepInfos = workflowRunToUpdate.state?.stepInfos ?? {};

    const mergedStepInfos = { ...existingStepInfos };

    for (const [stepId, info] of Object.entries(stepInfos)) {
      mergedStepInfos[stepId] = {
        ...existingStepInfos[stepId],
        ...info,
      };
    }

    const partialUpdate = {
      state: {
        ...workflowRunToUpdate.state,
        stepInfos: mergedStepInfos,
      },
    };

    await this.updateWorkflowRun({
      workflowRunId,
      workspaceId,
      partialUpdate,
    });
  }

  // Written from the locked state, or a concurrent step-info write (e.g. a form submission) would be reverted
  @WithLock('workflowRunId')
  async markWorkflowRunAsStopping({
    workflowRunId,
    workspaceId,
  }: {
    workflowRunId: string;
    workspaceId: string;
  }): Promise<boolean> {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    if (
      workflowRunToUpdate.status !== WorkflowRunStatus.RUNNING ||
      !isDefined(workflowRunToUpdate.state)
    ) {
      return false;
    }

    const { stepInfos, flow } = workflowRunToUpdate.state;

    await this.updateWorkflowRun({
      workflowRunId,
      workspaceId,
      partialUpdate: {
        status: WorkflowRunStatus.STOPPING,
        state: {
          ...workflowRunToUpdate.state,
          stepInfos: {
            ...stepInfos,
            ...setAllIteratorsStepInfosAsStopped({
              stepInfos,
              steps: flow.steps,
            }),
          },
        },
      },
    });

    return true;
  }

  // Shares the step-info write lock so of two concurrent callers the second finds the step no longer PENDING.
  // A stop is refused: endWorkflowRun fails a pending step, or leaves it PENDING with nothing to resume.
  @WithLock('workflowRunId')
  async updateStepInfoIfPending({
    stepId,
    stepInfo,
    workflowRunId,
    workspaceId,
  }: {
    stepId: string;
    stepInfo: Partial<WorkflowRunStepInfo>;
    workflowRunId: string;
    workspaceId: string;
  }): Promise<boolean> {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    const currentStepInfo = workflowRunToUpdate.state?.stepInfos?.[stepId];

    if (
      workflowRunToUpdate.status !== WorkflowRunStatus.RUNNING ||
      currentStepInfo?.status !== StepStatus.PENDING ||
      isDefined(currentStepInfo.error)
    ) {
      return false;
    }

    await this.updateWorkflowRun({
      workflowRunId,
      workspaceId,
      partialUpdate: {
        state: {
          ...workflowRunToUpdate.state,
          stepInfos: {
            ...workflowRunToUpdate.state?.stepInfos,
            // the step leaves PENDING, so it no longer waits
            [stepId]: { ...currentStepInfo, wait: undefined, ...stepInfo },
          },
        },
      },
    });

    return true;
  }

  @WithLock('workflowRunId')
  async updateWorkflowRunStep({
    workflowRunId,
    step,
    workspaceId,
  }: {
    workflowRunId: string;
    step: WorkflowAction;
    workspaceId: string;
  }) {
    const workflowRunToUpdate = await this.getWorkflowRunOrFail({
      workflowRunId,
      workspaceId,
    });

    if (
      workflowRunToUpdate.status === WorkflowRunStatus.COMPLETED ||
      workflowRunToUpdate.status === WorkflowRunStatus.FAILED
    ) {
      throw new WorkflowRunException(
        'Cannot update steps of a completed or failed workflow run',
        WorkflowRunExceptionCode.INVALID_OPERATION,
      );
    }

    const updatedSteps = workflowRunToUpdate.state?.flow?.steps?.map(
      (existingStep) => (step.id === existingStep.id ? step : existingStep),
    );

    const partialUpdate = {
      state: {
        ...workflowRunToUpdate.state,
        flow: {
          ...workflowRunToUpdate.state?.flow,
          steps: updatedSteps,
        },
      },
    };

    await this.updateWorkflowRun({ workflowRunId, workspaceId, partialUpdate });
  }

  async getWorkflowRun({
    workflowRunId,
    workspaceId,
  }: {
    workflowRunId: string;
    workspaceId: string;
  }): Promise<WorkflowRunWorkspaceEntity | null> {
    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workflowRunRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkflowRunWorkspaceEntity>(
          'workflowRun',
        );

      return await workflowRunRepository.findOne({
        where: { id: workflowRunId },
      });
    }, authContext);
  }

  async getWorkflowRunCoreWorkflowId({
    workflowRunId,
    workspaceId,
  }: {
    workflowRunId: string;
    workspaceId: string;
  }): Promise<string | null> {
    const authContext = buildSystemAuthContext(workspaceId);

    const workflowRun =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<WorkflowRunWorkspaceEntity>(
              'workflowRun',
            )
            .findOne({
              where: { id: workflowRunId },
              select: ['id', 'coreWorkflowId'],
            }),
        authContext,
      );

    return workflowRun?.coreWorkflowId ?? null;
  }

  // read with the requester's own permissions, which follow the visibility of the run's workflow
  async isWorkflowRunReadableByRequester({
    workflowRunId,
    authContext,
  }: {
    workflowRunId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<boolean> {
    try {
      const workflowRun =
        await this.workspaceOrmManager.executeInWorkspaceContext(
          () =>
            this.workspaceOrmManager
              .getRepository<WorkflowRunWorkspaceEntity>('workflowRun')
              .findOne({ where: { id: workflowRunId }, select: { id: true } }),
          authContext,
        );

      return isDefined(workflowRun);
    } catch (error) {
      if (error instanceof PermissionsException) {
        return false;
      }

      throw error;
    }
  }

  async assertWorkflowRunIsReadableByRequesterOrThrow({
    workflowRunId,
    authContext,
  }: {
    workflowRunId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    if (
      !(await this.isWorkflowRunReadableByRequester({
        workflowRunId,
        authContext,
      }))
    ) {
      throw new WorkflowRunException(
        `Workflow run not found: ${workflowRunId}`,
        WorkflowRunExceptionCode.WORKFLOW_RUN_NOT_FOUND,
      );
    }
  }

  async getWorkflowRunOrFail({
    workflowRunId,
    workspaceId,
  }: {
    workflowRunId: string;
    workspaceId: string;
  }): Promise<WorkflowRunWorkspaceEntity> {
    const workflowRun = await this.getWorkflowRun({
      workflowRunId,
      workspaceId,
    });

    if (!workflowRun) {
      throw new WorkflowRunException(
        'Workflow run not found',
        WorkflowRunExceptionCode.WORKFLOW_RUN_NOT_FOUND,
      );
    }

    return workflowRun;
  }

  async updateWorkflowRun({
    workflowRunId,
    workspaceId,
    partialUpdate,
  }: {
    workflowRunId: string;
    workspaceId: string;
    partialUpdate: Partial<WorkflowRunWorkspaceEntity>;
  }) {
    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const workflowRunRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkflowRunWorkspaceEntity>(
          'workflowRun',
        );

      const workflowRunToUpdate = await workflowRunRepository.findOneBy({
        id: workflowRunId,
      });

      if (!workflowRunToUpdate) {
        throw new WorkflowRunException(
          `workflowRun ${workflowRunId} not found`,
          WorkflowRunExceptionCode.WORKFLOW_RUN_NOT_FOUND,
        );
      }

      await workflowRunRepository.update(workflowRunToUpdate.id, partialUpdate);
    }, authContext);
  }

  private getInitState({
    workflowVersion,
    triggerPayload,
    identity,
    error,
  }: {
    workflowVersion: Pick<WorkflowVersionEntity, 'steps'> & {
      trigger: WorkflowTrigger | null;
    };
    triggerPayload: object;
    identity: RunIdentity | null;
    error?: string;
  }): WorkflowRunState | undefined {
    if (
      !isDefined(workflowVersion.trigger) ||
      !isDefined(workflowVersion.steps)
    ) {
      return undefined;
    }

    return {
      flow: {
        trigger: workflowVersion.trigger,
        steps: workflowVersion.steps,
      },
      stepInfos: {
        trigger: { status: StepStatus.NOT_STARTED, result: triggerPayload },
        ...Object.fromEntries(
          workflowVersion.steps.map((step) => [
            step.id,
            { status: StepStatus.NOT_STARTED },
          ]),
        ),
      },
      identity,
      workflowRunError: error,
    };
  }

  private markRunningStepsAsFailed({
    stepInfosToUpdate,
  }: {
    stepInfosToUpdate: Record<string, WorkflowRunStepInfo>;
  }) {
    return Object.entries(stepInfosToUpdate ?? {})
      .map(([stepId, step]) => {
        if (
          step.status === StepStatus.RUNNING ||
          step.status === StepStatus.PENDING
        ) {
          return {
            [stepId]: {
              ...step,
              status: StepStatus.FAILED,
              error: 'Workflow has been ended before this step was completed',
            },
          };
        }

        return {
          [stepId]: step,
        };
      })
      .reduce((acc, current) => {
        return {
          ...acc,
          ...current,
        };
      }, {});
  }
}
