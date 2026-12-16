/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import {
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { type RecordAccessGroupPlanObjectStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-object-step.type';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

@Injectable()
export class RecordAccessGroupDeferredPlanExecutorService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
  ) {}

  async executePlan(workspaceId: string): Promise<void> {
    await this.recordAccessGroupPlanService.resetLockedRetries(workspaceId);

    let step =
      await this.recordAccessGroupPlanService.findNextStep(workspaceId);

    while (isDefined(step)) {
      switch (step.type) {
        case 'object':
          await this.runObjectStep({ workspaceId, step });
          break;
        case 'record':
          await this.runRecordStep({ workspaceId, step });
          break;
        default:
          assertUnreachable(step);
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
    step,
  }: {
    workspaceId: string;
    step: RecordAccessGroupPlanRecordStep;
  }): Promise<void> {
    const remainingRetryDelay = (step.lockedRetry?.retryAt ?? 0) - Date.now();

    if (remainingRetryDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingRetryDelay));
    }

    const { changedRecordIds, lockedRecordIds } =
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
        {
          workspaceId,
          objectMetadataId: step.objectMetadataId,
          recordIds: step.recordIds,
        },
      );

    await this.recordAccessGroupPlanService.trackRecordStepProgress({
      workspaceId,
      step,
      changedRecordIds,
      lockedRecordIds,
    });
  }

  private async runObjectStep({
    workspaceId,
    step: { objectMetadataId, accessGroupIdChanges, afterRecordId },
  }: {
    workspaceId: string;
    step: Pick<
      RecordAccessGroupPlanObjectStep,
      'objectMetadataId' | 'accessGroupIdChanges' | 'afterRecordId'
    >;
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
      const { lockedRecordIds } =
        await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
          { workspaceId, objectMetadataId, recordIds },
        );

      await this.recordAccessGroupPlanService.trackObjectStepProgress({
        workspaceId,
        objectMetadataId,
        recordIds,
        lockedRecordIds,
      });

      recordIds =
        await this.recordAccessGroupComputationService.findRecordIdsToRecompute(
          {
            workspaceId,
            recordsToRecompute,
            afterRecordId: recordIds[recordIds.length - 1],
          },
        );
    }
  }
}
