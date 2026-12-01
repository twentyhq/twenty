/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type RecordAccessGroupInMemoryPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-in-memory-plan-step.type';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

@Injectable()
export class RecordAccessGroupInMemoryPlanExecutorService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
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

      pendingSteps.push(
        ...buildRecordPlanSteps(
          await this.runStep({ workspaceId, step, transactionScope }),
        ),
      );
    }

    return deferredSteps;
  }

  private async runStep({
    workspaceId,
    step: {
      objectMetadataId,
      recordIds,
      fromRelatedObjectMetadataIds,
      writtenRecords,
    },
    transactionScope,
  }: {
    workspaceId: string;
    step: RecordAccessGroupInMemoryPlanStep;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RelatedRecords[]> {
    const { changedRecordIds } =
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
        { workspaceId, objectMetadataId, recordIds, transactionScope },
      );

    if (isDefined(writtenRecords)) {
      return this.recordAccessGroupPropagationService.findRelatedRecordsAfterWrite(
        {
          workspaceId,
          objectMetadataId,
          writtenRecordIds: recordIds,
          changedRecordIds,
          recordsBefore: writtenRecords.recordsBefore,
          updatedColumnNames: writtenRecords.updatedColumnNames,
          transactionScope,
        },
      );
    }

    return this.recordAccessGroupPropagationService.findRelatedRecordsAfterRecompute(
      {
        workspaceId,
        objectMetadataId,
        changedRecordIds,
        fromRelatedObjectMetadataIds,
        transactionScope,
      },
    );
  }
}
