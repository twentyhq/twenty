/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { AccessGroupPropagationPlanService } from 'src/engine/permissions/internal/access-group/services/access-group-propagation-plan.service';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';
import { buildRecordComputePlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-compute-plan-steps.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { DeferredWorkspaceOperationHandlerDecorator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/decorators/deferred-workspace-operation-handler.decorator';
import { type DeferredWorkspaceOperationHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/interfaces/deferred-workspace-operation-handler.interface';
import { type DeferredWorkspaceOperationExecutionArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-execution-args.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

const MAX_LOCKED_RECORDS_ATTEMPTS = 5;
const LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS = 1_000;

type LockedRetry = { lockedAt: number; attempt: number };

type AddSteps = (
  steps: AccessGroupComputePlanStep[],
  lockedRetry?: LockedRetry,
) => Promise<void>;

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('compute_recordAccessGroupIds')
export class ComputeRecordAccessGroupIdsDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'compute_recordAccessGroupIds'> {
  readonly metadataNamesToLoad = ['objectMetadata' as const];

  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly accessGroupPropagationPlanService: AccessGroupPropagationPlanService,
  ) {}

  async execute({
    workspaceId,
    payload: { objectComputes },
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>
  >): Promise<void> {
    await this.accessGroupPropagationPlanService.resetLockedRetryExhaustion(
      workspaceId,
    );

    const steps = [...objectComputes];
    const lockedRetryByStep = new Map<
      AccessGroupComputePlanStep,
      LockedRetry
    >();
    const addSteps: AddSteps = async (stepsToAdd, lockedRetry) => {
      if (!isNonEmptyArray(stepsToAdd)) {
        return;
      }

      await this.accessGroupPropagationPlanService.addStepsToInProgressPlan({
        workspaceId,
        steps: stepsToAdd,
      });
      steps.push(...stepsToAdd);

      if (isDefined(lockedRetry)) {
        for (const stepToAdd of stepsToAdd) {
          lockedRetryByStep.set(stepToAdd, lockedRetry);
        }
      }
    };
    let exhaustedRecordCount = 0;

    for (const step of steps) {
      if (step.isComputed) {
        continue;
      }

      exhaustedRecordCount += await this.runStep({
        workspaceId,
        step,
        lockedRetry: lockedRetryByStep.get(step),
        addSteps,
      });

      await this.accessGroupPropagationPlanService.completeNextObjectCompute(
        workspaceId,
      );
    }

    if (exhaustedRecordCount > 0) {
      throw new PermissionsException(
        `${exhaustedRecordCount} record(s) still locked after ${MAX_LOCKED_RECORDS_ATTEMPTS} attempts, kept in the access group plan for retry`,
        PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED,
      );
    }
  }

  private async runStep({
    workspaceId,
    step: {
      objectMetadataId,
      accessGroupIdChanges,
      afterRecordId,
      recordIds,
      fromRelatedObjectMetadataIds,
      lockedAttemptCount = 0,
    },
    lockedRetry,
    addSteps,
  }: {
    workspaceId: string;
    step: AccessGroupComputePlanStep;
    lockedRetry: LockedRetry | undefined;
    addSteps: AddSteps;
  }): Promise<number> {
    if (!isDefined(recordIds)) {
      let exhaustedRecordCount = 0;

      await this.recomputeObjectStep({
        workspaceId,
        objectMetadataId,
        afterRecordId: afterRecordId ?? null,
        accessGroupIdChanges,
        onLockedRecordIds: async (lockedRecordIds) => {
          exhaustedRecordCount += await this.addLockedRecordSteps({
            workspaceId,
            objectMetadataId,
            lockedRecordIds,
            lockedAttemptCount: 1,
            attempt: 1,
            addSteps,
          });
        },
      });

      return exhaustedRecordCount;
    }

    await this.waitForLockedRetryDelay(lockedRetry);

    const { followingRecords, lockedRecordIds } =
      await this.recordAccessGroupPropagationService.recomputeRecordAccessGroupIdsOfRecordsAndFindFollowingRecords(
        {
          workspaceId,
          objectMetadataId,
          recordIds,
          fromRelatedObjectMetadataIds,
        },
      );

    await addSteps(buildRecordComputePlanSteps(followingRecords));

    return this.addLockedRecordSteps({
      workspaceId,
      objectMetadataId,
      lockedRecordIds,
      fromRelatedObjectMetadataIds,
      lockedAttemptCount: lockedAttemptCount + 1,
      attempt: (lockedRetry?.attempt ?? 0) + 1,
      addSteps,
    });
  }

  private async recomputeObjectStep({
    workspaceId,
    objectMetadataId,
    afterRecordId,
    accessGroupIdChanges,
    onLockedRecordIds,
  }: Pick<
    AccessGroupComputePlanStep,
    'objectMetadataId' | 'accessGroupIdChanges'
  > & {
    workspaceId: string;
    afterRecordId: string | null;
    onLockedRecordIds: (lockedRecordIds: string[]) => Promise<void>;
  }): Promise<void> {
    if (isDefined(accessGroupIdChanges)) {
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsAffectedByAccessGroupIdChanges(
        {
          workspaceId,
          objectMetadataId,
          afterRecordId,
          onLockedRecordIds,
          ...accessGroupIdChanges,
        },
      );

      return;
    }

    await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfAllObjectRecords(
      { workspaceId, objectMetadataId, afterRecordId, onLockedRecordIds },
    );
  }

  private async addLockedRecordSteps({
    workspaceId,
    objectMetadataId,
    lockedRecordIds,
    fromRelatedObjectMetadataIds,
    lockedAttemptCount,
    attempt,
    addSteps,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    lockedRecordIds: string[];
    fromRelatedObjectMetadataIds?: string[];
    lockedAttemptCount: number;
    attempt: number;
    addSteps: AddSteps;
  }): Promise<number> {
    if (!isNonEmptyArray(lockedRecordIds)) {
      return 0;
    }

    const lockedSteps = buildRecordComputePlanSteps([
      {
        objectMetadataId,
        recordIds: lockedRecordIds,
        fromRelatedObjectMetadataIds,
      },
    ]).map((step) => ({ ...step, lockedAttemptCount }));

    if (attempt < MAX_LOCKED_RECORDS_ATTEMPTS) {
      await addSteps(lockedSteps, { lockedAt: Date.now(), attempt });

      return 0;
    }

    await this.accessGroupPropagationPlanService.addStepsToInProgressPlan({
      workspaceId,
      steps: lockedSteps.map((step) => ({
        ...step,
        isLockedRetryExhausted: true,
      })),
    });

    return lockedRecordIds.length;
  }

  private async waitForLockedRetryDelay(
    lockedRetry: LockedRetry | undefined,
  ): Promise<void> {
    if (!isDefined(lockedRetry)) {
      return;
    }

    const remainingDelay =
      LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS *
        2 ** (lockedRetry.attempt - 1) -
      (Date.now() - lockedRetry.lockedAt);

    if (remainingDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingDelay));
    }
  }
}
