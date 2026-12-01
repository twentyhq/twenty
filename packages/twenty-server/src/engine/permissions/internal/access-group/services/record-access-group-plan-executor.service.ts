/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type RecordAccessGroupPlanObjectStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-object-step.type';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

@Injectable()
export class RecordAccessGroupPlanExecutorService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
  ) {}

  async executePlanInWrite({
    workspaceId,
    steps,
    transactionScope,
    maxRecordsPerStep = MAX_RECORDS_RECOMPUTED_IN_WRITE,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupPlanRecordStep[];
    transactionScope: RecordPermissionTransactionScope;
    maxRecordsPerStep?: number;
  }): Promise<RecordAccessGroupPlanRecordStep[]> {
    const pendingSteps = [...steps];
    const deferredSteps: RecordAccessGroupPlanRecordStep[] = [];

    for (const step of pendingSteps) {
      if (step.recordIds.length > maxRecordsPerStep) {
        deferredSteps.push(step);
        continue;
      }

      const { relatedRecords } = await this.runRecordStep({
        workspaceId,
        step,
        transactionScope,
      });

      pendingSteps.push(...buildRecordPlanSteps(relatedRecords));
    }

    return deferredSteps;
  }

  async executePersistedPlan(workspaceId: string): Promise<void> {
    await this.recordAccessGroupPlanService.resetLockedRecordSteps(workspaceId);

    let step =
      await this.recordAccessGroupPlanService.findNextStep(workspaceId);

    while (isDefined(step)) {
      if (step.type === 'object') {
        await this.runPersistedObjectStep({ workspaceId, step });
      } else {
        await this.runPersistedRecordStep({ workspaceId, step });
      }

      await this.recordAccessGroupPlanService.completeNextStep(workspaceId);

      step = await this.recordAccessGroupPlanService.findNextStep(workspaceId);
    }

    const exhaustedRecordCount =
      await this.recordAccessGroupPlanService.countExhaustedLockedRecords(
        workspaceId,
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
    step: { objectMetadataId, recordIds, fromRelatedObjectMetadataIds },
    transactionScope,
  }: {
    workspaceId: string;
    step: RecordAccessGroupPlanRecordStep;
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<{ relatedRecords: RelatedRecords[]; lockedRecordIds: string[] }> {
    const { changedRecordIds, lockedRecordIds } =
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
        { workspaceId, objectMetadataId, recordIds, transactionScope },
      );

    return {
      relatedRecords:
        await this.recordAccessGroupPropagationService.findRelatedRecordsAfterRecompute(
          {
            workspaceId,
            objectMetadataId,
            changedRecordIds,
            fromRelatedObjectMetadataIds,
            transactionScope,
          },
        ),
      lockedRecordIds,
    };
  }

  private async runPersistedRecordStep({
    workspaceId,
    step,
  }: {
    workspaceId: string;
    step: RecordAccessGroupPlanRecordStep;
  }): Promise<void> {
    const remainingRetryDelay = (step.lockedRetry?.retryAt ?? 0) - Date.now();

    if (remainingRetryDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingRetryDelay));
    }

    const { relatedRecords, lockedRecordIds } = await this.runRecordStep({
      workspaceId,
      step,
    });

    await this.recordAccessGroupPlanService.addSteps({
      workspaceId,
      steps: buildRecordPlanSteps(relatedRecords),
    });

    if (isNonEmptyArray(lockedRecordIds)) {
      await this.recordAccessGroupPlanService.addLockedRecordSteps({
        workspaceId,
        objectMetadataId: step.objectMetadataId,
        lockedRecordIds,
        fromRelatedObjectMetadataIds: step.fromRelatedObjectMetadataIds,
        attemptCount: (step.lockedRetry?.attemptCount ?? 0) + 1,
      });
    }
  }

  private async runPersistedObjectStep({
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
      const { lockedRecordIds } =
        await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
          { workspaceId, objectMetadataId, recordIds },
        );

      if (isNonEmptyArray(lockedRecordIds)) {
        await this.recordAccessGroupPlanService.addLockedRecordSteps({
          workspaceId,
          objectMetadataId,
          lockedRecordIds,
          fromRelatedObjectMetadataIds: [],
          attemptCount: 1,
        });
      }

      await this.recordAccessGroupPlanService.trackComputedRecords({
        workspaceId,
        recordCount: recordIds.length,
        afterRecordId: lastRecordId,
      });

      recordIds =
        await this.recordAccessGroupComputationService.findRecordIdsToRecompute(
          { workspaceId, recordsToRecompute, afterRecordId: lastRecordId },
        );
    }
  }
}
