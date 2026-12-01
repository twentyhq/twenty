/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME } from 'src/engine/permissions/internal/access-group/constants/compute-record-access-group-ids-operation-name.constant';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type RecordAccessGroupPlanObjectStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-object-step.type';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';

const MAX_LOCKED_RECORDS_ATTEMPTS = 5;
const LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS = 1_000;

const isStepPending = (step: RecordAccessGroupPlanStep) =>
  !step.isComputed &&
  !(step.type === 'record' && step.lockedRetry?.isExhausted);

const resetLockedRetry = (
  step: RecordAccessGroupPlanStep,
): RecordAccessGroupPlanStep => {
  if (step.type !== 'record' || !isDefined(step.lockedRetry)) {
    return step;
  }

  return {
    ...step,
    lockedRetry: { attemptCount: 0, retryAt: Date.now(), isExhausted: false },
  };
};

@Injectable()
export class RecordAccessGroupDeferredPlanExecutorService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
  ) {}

  async executePlan(workspaceId: string): Promise<void> {
    await this.updateSteps({
      workspaceId,
      updateSteps: (steps) => steps.map(resetLockedRetry),
    });

    let step = await this.findNextStep(workspaceId);

    while (isDefined(step)) {
      if (step.type === 'object') {
        await this.runObjectStep({ workspaceId, step });
      } else {
        await this.runRecordStep({ workspaceId, step });
      }

      await this.updateNextStep({
        workspaceId,
        updateStep: (nextStep) => ({ ...nextStep, isComputed: true }),
      });

      step = await this.findNextStep(workspaceId);
    }

    const exhaustedRecordCount = (await this.findSteps(workspaceId)).reduce(
      (recordCount, savedStep) =>
        savedStep.type === 'record' && savedStep.lockedRetry?.isExhausted
          ? recordCount + savedStep.recordIds.length
          : recordCount,
      0,
    );

    if (exhaustedRecordCount > 0) {
      throw new PermissionsException(
        `${exhaustedRecordCount} record(s) still locked after every retry, kept in the access group plan`,
        PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED,
      );
    }
  }

  private async runRecordStep({
    workspaceId,
    step: {
      objectMetadataId,
      recordIds,
      fromRelatedObjectMetadataIds,
      lockedRetry,
    },
  }: {
    workspaceId: string;
    step: RecordAccessGroupPlanRecordStep;
  }): Promise<void> {
    const remainingRetryDelay = (lockedRetry?.retryAt ?? 0) - Date.now();

    if (remainingRetryDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingRetryDelay));
    }

    const { changedRecordIds, lockedRecordIds } =
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
        { workspaceId, objectMetadataId, recordIds },
      );
    const relatedRecords =
      await this.recordAccessGroupPropagationService.findRelatedRecordsAfterRecompute(
        {
          workspaceId,
          objectMetadataId,
          changedRecordIds,
          fromRelatedObjectMetadataIds,
        },
      );

    await this.addSteps({
      workspaceId,
      steps: [
        ...buildRecordPlanSteps(relatedRecords),
        ...this.buildLockedRecordSteps({
          objectMetadataId,
          lockedRecordIds,
          fromRelatedObjectMetadataIds,
          attemptCount: (lockedRetry?.attemptCount ?? 0) + 1,
        }),
      ],
    });
  }

  private async runObjectStep({
    workspaceId,
    step: { objectMetadataId, accessGroupIdChanges, afterRecordId },
  }: {
    workspaceId: string;
    step: RecordAccessGroupPlanObjectStep;
  }): Promise<void> {
    const recordsToRecompute =
      await this.recordAccessGroupComputationService.findRecordsToRecompute({
        workspaceId,
        objectMetadataId,
        accessGroupIdChanges,
      });

    if (!isDefined(recordsToRecompute)) {
      return;
    }

    let recordIds =
      await this.recordAccessGroupComputationService.findRecordIdsToRecompute({
        workspaceId,
        recordsToRecompute,
        afterRecordId: afterRecordId ?? null,
      });

    while (isNonEmptyArray(recordIds)) {
      const lastRecordId = recordIds[recordIds.length - 1];
      const recordCount = recordIds.length;
      const { lockedRecordIds } =
        await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
          { workspaceId, objectMetadataId, recordIds },
        );

      await this.addSteps({
        workspaceId,
        steps: this.buildLockedRecordSteps({
          objectMetadataId,
          lockedRecordIds,
          fromRelatedObjectMetadataIds: [],
          attemptCount: 1,
        }),
      });
      await this.updateNextStep({
        workspaceId,
        updateStep: (nextStep) =>
          nextStep.type === 'object'
            ? {
                ...nextStep,
                computedRecordCount: nextStep.computedRecordCount + recordCount,
                afterRecordId: lastRecordId,
              }
            : nextStep,
      });

      recordIds =
        await this.recordAccessGroupComputationService.findRecordIdsToRecompute(
          { workspaceId, recordsToRecompute, afterRecordId: lastRecordId },
        );
    }
  }

  private buildLockedRecordSteps({
    objectMetadataId,
    lockedRecordIds,
    fromRelatedObjectMetadataIds,
    attemptCount,
  }: {
    objectMetadataId: string;
    lockedRecordIds: string[];
    fromRelatedObjectMetadataIds: string[];
    attemptCount: number;
  }): RecordAccessGroupPlanRecordStep[] {
    const lockedRetry = {
      attemptCount,
      retryAt:
        Date.now() +
        LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS * 2 ** (attemptCount - 1),
      isExhausted: attemptCount >= MAX_LOCKED_RECORDS_ATTEMPTS,
    };

    return buildRecordPlanSteps([
      {
        objectMetadataId,
        recordIds: lockedRecordIds,
        fromRelatedObjectMetadataIds,
      },
    ]).map((step) => ({ ...step, lockedRetry }));
  }

  private async findSteps(
    workspaceId: string,
  ): Promise<RecordAccessGroupPlanStep[]> {
    const payload =
      await this.deferredWorkspaceOperationRunnerService.findInProgressOperationPayload(
        { workspaceId, name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME },
      );

    return isDefined(payload) ? payload.steps : [];
  }

  private async findNextStep(
    workspaceId: string,
  ): Promise<RecordAccessGroupPlanStep | undefined> {
    return (await this.findSteps(workspaceId)).find(isStepPending);
  }

  private async addSteps({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupPlanStep[];
  }): Promise<void> {
    if (!isNonEmptyArray(steps)) {
      return;
    }

    await this.updateSteps({
      workspaceId,
      updateSteps: (savedSteps) => [...savedSteps, ...steps],
    });
  }

  private async updateNextStep({
    workspaceId,
    updateStep,
  }: {
    workspaceId: string;
    updateStep: (step: RecordAccessGroupPlanStep) => RecordAccessGroupPlanStep;
  }): Promise<void> {
    await this.updateSteps({
      workspaceId,
      updateSteps: (steps) => {
        const nextStepIndex = steps.findIndex(isStepPending);

        return steps
          .map((step, index) =>
            index === nextStepIndex ? updateStep(step) : step,
          )
          .filter((step) => !(step.type === 'record' && step.isComputed));
      },
    });
  }

  private async updateSteps({
    workspaceId,
    updateSteps,
  }: {
    workspaceId: string;
    updateSteps: (
      steps: RecordAccessGroupPlanStep[],
    ) => RecordAccessGroupPlanStep[];
  }): Promise<void> {
    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: ({ steps }) => ({ steps: updateSteps(steps) }),
      },
    );
  }
}
