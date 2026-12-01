/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { AccessGroupPropagationPlanService } from 'src/engine/permissions/internal/access-group/services/access-group-propagation-plan.service';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';
import { type ObjectAccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/object-access-group-compute-plan-step.type';
import { getAccessGroupComputePlanSteps } from 'src/engine/permissions/internal/access-group/utils/get-access-group-compute-plan-steps.util';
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

type LockedRetryTiming = { lockedAt: number; attempt: number };

type AddSteps = (args: {
  stepsToAdd: AccessGroupComputePlanStep[];
  lockedRetryTiming?: LockedRetryTiming;
}) => Promise<void>;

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
    payload,
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>
  >): Promise<void> {
    await this.accessGroupPropagationPlanService.resetLockedRetryExhaustion(
      workspaceId,
    );

    const steps = getAccessGroupComputePlanSteps(payload);
    const lockedRetryTimingByStep = new Map<
      AccessGroupComputePlanStep,
      LockedRetryTiming
    >();
    const addSteps: AddSteps = async ({ stepsToAdd, lockedRetryTiming }) => {
      if (!isNonEmptyArray(stepsToAdd)) {
        return;
      }

      await this.accessGroupPropagationPlanService.addStepsToInProgressPlan({
        workspaceId,
        steps: stepsToAdd,
      });
      steps.push(...stepsToAdd);

      if (isDefined(lockedRetryTiming)) {
        for (const stepToAdd of stepsToAdd) {
          lockedRetryTimingByStep.set(stepToAdd, lockedRetryTiming);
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
        lockedRetryTiming: lockedRetryTimingByStep.get(step),
        addSteps,
      });

      await this.accessGroupPropagationPlanService.completeNextStep(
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
    step,
    lockedRetryTiming,
    addSteps,
  }: {
    workspaceId: string;
    step: AccessGroupComputePlanStep;
    lockedRetryTiming: LockedRetryTiming | undefined;
    addSteps: AddSteps;
  }): Promise<number> {
    if (step.type === 'object') {
      let exhaustedRecordCount = 0;

      await this.recomputeObjectStep({
        workspaceId,
        objectMetadataId: step.objectMetadataId,
        afterRecordId: step.afterRecordId ?? null,
        accessGroupIdChanges: step.accessGroupIdChanges,
        onLockedRecordIds: async (lockedRecordIds) => {
          exhaustedRecordCount += await this.addLockedRecordSteps({
            workspaceId,
            objectMetadataId: step.objectMetadataId,
            lockedRecordIds,
            fromRelatedObjectMetadataIds: [],
            attemptCount: 1,
            attemptInRun: 1,
            addSteps,
          });
        },
      });

      return exhaustedRecordCount;
    }

    await this.waitForLockedRetryDelay(lockedRetryTiming);

    const { followingRecords, lockedRecordIds } =
      await this.recordAccessGroupPropagationService.recomputeRecordAccessGroupIdsOfRecordsAndFindFollowingRecords(
        {
          workspaceId,
          objectMetadataId: step.objectMetadataId,
          recordIds: step.recordIds,
          fromRelatedObjectMetadataIds: step.fromRelatedObjectMetadataIds,
        },
      );

    await addSteps({
      stepsToAdd: buildRecordComputePlanSteps(followingRecords),
    });

    return this.addLockedRecordSteps({
      workspaceId,
      objectMetadataId: step.objectMetadataId,
      lockedRecordIds,
      fromRelatedObjectMetadataIds: step.fromRelatedObjectMetadataIds,
      attemptCount: (step.lockedRetry?.attemptCount ?? 0) + 1,
      attemptInRun: (lockedRetryTiming?.attempt ?? 0) + 1,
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
    ObjectAccessGroupComputePlanStep,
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
    attemptCount,
    attemptInRun,
    addSteps,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    lockedRecordIds: string[];
    fromRelatedObjectMetadataIds: string[];
    attemptCount: number;
    attemptInRun: number;
    addSteps: AddSteps;
  }): Promise<number> {
    if (!isNonEmptyArray(lockedRecordIds)) {
      return 0;
    }

    const isExhausted = attemptInRun >= MAX_LOCKED_RECORDS_ATTEMPTS;
    const lockedSteps = buildRecordComputePlanSteps([
      {
        objectMetadataId,
        recordIds: lockedRecordIds,
        fromRelatedObjectMetadataIds,
      },
    ]).map((step) => ({
      ...step,
      lockedRetry: { attemptCount, isExhausted },
    }));

    if (!isExhausted) {
      await addSteps({
        stepsToAdd: lockedSteps,
        lockedRetryTiming: {
          lockedAt: Date.now(),
          attempt: attemptInRun,
        },
      });

      return 0;
    }

    await this.accessGroupPropagationPlanService.addStepsToInProgressPlan({
      workspaceId,
      steps: lockedSteps,
    });

    return lockedRecordIds.length;
  }

  private async waitForLockedRetryDelay(
    lockedRetryTiming: LockedRetryTiming | undefined,
  ): Promise<void> {
    if (!isDefined(lockedRetryTiming)) {
      return;
    }

    const remainingDelay =
      LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS *
        2 ** (lockedRetryTiming.attempt - 1) -
      (Date.now() - lockedRetryTiming.lockedAt);

    if (remainingDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingDelay));
    }
  }
}
