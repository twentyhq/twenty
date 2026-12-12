/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPlanBuilderService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan-builder.service';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { type RecordAccessGroupInMemoryPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-in-memory-plan-step.type';
import { buildLockedRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-locked-record-plan-steps.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

@Injectable()
export class RecordAccessGroupInMemoryPlanExecutorService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPlanBuilderService: RecordAccessGroupPlanBuilderService,
  ) {}

  async executePlan({
    workspaceId,
    steps,
    transactionScope,
    maxRecordsPerStep = MAX_RECORDS_RECOMPUTED_IN_WRITE,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupInMemoryPlanStep[];
    transactionScope: RecordPermissionTransactionScope;
    maxRecordsPerStep?: number;
  }): Promise<RecordAccessGroupInMemoryPlanStep[]> {
    const pendingSteps = [...steps];
    const deferredSteps: RecordAccessGroupInMemoryPlanStep[] = [];

    for (const step of pendingSteps) {
      if (step.recordIds.length > maxRecordsPerStep) {
        deferredSteps.push(step);
        continue;
      }

      const { nextSteps, lockedRecordSteps } = await this.runStep({
        workspaceId,
        step,
        transactionScope,
      });

      pendingSteps.push(...nextSteps);
      deferredSteps.push(...lockedRecordSteps);
    }

    return deferredSteps;
  }

  private async runStep({
    workspaceId,
    step,
    transactionScope,
  }: {
    workspaceId: string;
    step: RecordAccessGroupInMemoryPlanStep;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<{
    nextSteps: RecordAccessGroupPlanRecordStep[];
    lockedRecordSteps: RecordAccessGroupPlanRecordStep[];
  }> {
    const { changedRecordIds, lockedRecordIds } =
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
        {
          workspaceId,
          objectMetadataId: step.objectMetadataId,
          recordIds: step.recordIds,
          transactionScope,
        },
      );

    return {
      nextSteps: await this.recordAccessGroupPlanBuilderService.buildNextSteps({
        workspaceId,
        step,
        changedRecordIds,
        transactionScope,
      }),
      lockedRecordSteps: buildLockedRecordPlanSteps({
        objectMetadataId: step.objectMetadataId,
        lockedRecordIds,
        fromRelatedObjectMetadataIds: step.fromRelatedObjectMetadataIds,
        attemptCount: 1,
      }),
    };
  }
}
