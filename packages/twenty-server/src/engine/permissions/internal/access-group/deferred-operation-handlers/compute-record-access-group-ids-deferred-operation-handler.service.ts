/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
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
const LOCKED_RECORDS_RETRY_DELAY_MILLISECONDS = 2_000;

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('compute_recordAccessGroupIds')
export class ComputeRecordAccessGroupIdsDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'compute_recordAccessGroupIds'> {
  readonly metadataNamesToLoad = ['objectMetadata' as const];

  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly accessGroupPropagationPlanService: AccessGroupPropagationPlanService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  async execute({
    workspaceId,
    payload: { objectComputes },
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>
  >): Promise<void> {
    const steps = [...objectComputes];
    const lockedAtByStep = new Map<AccessGroupComputePlanStep, number>();

    for (const step of steps) {
      if (step.isComputed) {
        continue;
      }

      const stepsToAdd = await this.runStep({
        workspaceId,
        step,
        lockedAt: lockedAtByStep.get(step),
      });

      await this.accessGroupPropagationPlanService.addStepsToInProgressPlan({
        workspaceId,
        steps: stepsToAdd,
      });
      steps.push(...stepsToAdd);

      const lockedAt = Date.now();

      for (const stepToAdd of stepsToAdd) {
        if (isDefined(stepToAdd.lockedAttemptCount)) {
          lockedAtByStep.set(stepToAdd, lockedAt);
        }
      }

      await this.accessGroupPropagationPlanService.completeNextObjectCompute(
        workspaceId,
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
    lockedAt,
  }: {
    workspaceId: string;
    step: AccessGroupComputePlanStep;
    lockedAt: number | undefined;
  }): Promise<AccessGroupComputePlanStep[]> {
    if (!isDefined(recordIds)) {
      return this.buildLockedRecordSteps({
        workspaceId,
        objectMetadataId,
        lockedRecordIds: await this.recomputeObjectStep({
          workspaceId,
          objectMetadataId,
          afterRecordId: afterRecordId ?? null,
          accessGroupIdChanges,
        }),
        attemptCount: 1,
      });
    }

    await this.waitForLockedRecordsRetryDelay(lockedAt);

    const { followingRecords, lockedRecordIds } =
      await this.recordAccessGroupPropagationService.recomputeRecordAccessGroupIdsOfRecordsAndFindFollowingRecords(
        {
          workspaceId,
          objectMetadataId,
          recordIds,
          fromRelatedObjectMetadataIds,
        },
      );

    return [
      ...buildRecordComputePlanSteps(followingRecords),
      ...this.buildLockedRecordSteps({
        workspaceId,
        objectMetadataId,
        lockedRecordIds,
        fromRelatedObjectMetadataIds,
        attemptCount: lockedAttemptCount + 1,
      }),
    ];
  }

  private async waitForLockedRecordsRetryDelay(
    lockedAt: number | undefined,
  ): Promise<void> {
    if (!isDefined(lockedAt)) {
      return;
    }

    const remainingDelay =
      LOCKED_RECORDS_RETRY_DELAY_MILLISECONDS - (Date.now() - lockedAt);

    if (remainingDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingDelay));
    }
  }

  private async recomputeObjectStep({
    workspaceId,
    objectMetadataId,
    afterRecordId,
    accessGroupIdChanges,
  }: Pick<
    AccessGroupComputePlanStep,
    'objectMetadataId' | 'accessGroupIdChanges'
  > & {
    workspaceId: string;
    afterRecordId: string | null;
  }): Promise<string[]> {
    if (isDefined(accessGroupIdChanges)) {
      return this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsAffectedByAccessGroupIdChanges(
        {
          workspaceId,
          objectMetadataId,
          afterRecordId,
          ...accessGroupIdChanges,
        },
      );
    }

    return this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfAllObjectRecords(
      { workspaceId, objectMetadataId, afterRecordId },
    );
  }

  private buildLockedRecordSteps({
    workspaceId,
    objectMetadataId,
    lockedRecordIds,
    fromRelatedObjectMetadataIds,
    attemptCount,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    lockedRecordIds: string[];
    fromRelatedObjectMetadataIds?: string[];
    attemptCount: number;
  }): AccessGroupComputePlanStep[] {
    if (!isNonEmptyArray(lockedRecordIds)) {
      return [];
    }

    if (attemptCount >= MAX_LOCKED_RECORDS_ATTEMPTS) {
      this.exceptionHandlerService.captureExceptions(
        [
          new PermissionsException(
            `Record access group recompute gave up on ${lockedRecordIds.length} record(s) of object ${objectMetadataId} still locked after ${attemptCount} attempts`,
            PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED,
          ),
        ],
        { workspace: { id: workspaceId } },
      );

      return [];
    }

    return buildRecordComputePlanSteps([
      {
        objectMetadataId,
        recordIds: lockedRecordIds,
        fromRelatedObjectMetadataIds,
      },
    ]).map((step) => ({ ...step, lockedAttemptCount: attemptCount }));
  }
}
