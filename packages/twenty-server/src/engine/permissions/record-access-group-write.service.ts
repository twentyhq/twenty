/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupInMemoryPlanExecutorService } from 'src/engine/permissions/internal/access-group/services/record-access-group-in-memory-plan-executor.service';
import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { type RecordAccessGroupInMemoryPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-in-memory-plan-step.type';
import { type RecordAccessGroupPlanBeforeRecordDeleted } from 'src/engine/permissions/types/record-access-group-plan-before-record-deleted.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

@Injectable()
export class RecordAccessGroupWriteService {
  constructor(
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
    private readonly recordAccessGroupInMemoryPlanExecutorService: RecordAccessGroupInMemoryPlanExecutorService,
  ) {}

  async isWriteTransactionRequired(args: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupPlanService.isWriteTransactionRequired(args);
  }

  async isRecordsBeforeWriteRequired(args: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupPlanService.isRecordsBeforeWriteRequired(args);
  }

  async buildPlanBeforeRecordDeleted(args: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    recordsBefore: Record<string, unknown>[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupPlanBeforeRecordDeleted> {
    return this.recordAccessGroupPlanService.buildPlanBeforeRecordDeleted(args);
  }

  async recomputeAfterWrite({
    workspaceId,
    objectMetadataId,
    writtenRecordIds,
    isRecomputingWrittenRecords,
    recordsBefore,
    updatedColumnNames,
    planBeforeRecordDeleted,
    isInTransaction,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    writtenRecordIds: string[];
    isRecomputingWrittenRecords: boolean;
    recordsBefore: Record<string, unknown>[];
    updatedColumnNames?: string[];
    planBeforeRecordDeleted?: RecordAccessGroupPlanBeforeRecordDeleted;
    isInTransaction: boolean;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupInMemoryPlanStep[]> {
    const plan =
      planBeforeRecordDeleted ??
      (await this.recordAccessGroupPlanService.buildPlanAfterRecordUpdated({
        workspaceId,
        objectMetadataId,
        writtenRecordIds,
        isRecomputingWrittenRecords,
        recordsBefore,
        updatedColumnNames,
        transactionScope,
      }));

    if (!isInTransaction) {
      return plan;
    }

    return this.recordAccessGroupInMemoryPlanExecutorService.executePlan({
      workspaceId,
      steps: plan,
      transactionScope,
    });
  }

  async recomputeAfterAccessGroupChanged({
    workspaceId,
    objectMetadataId,
    recordIds,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const { afterCommit } = transactionScope;
    const deferredSteps =
      await this.recordAccessGroupInMemoryPlanExecutorService.executePlan({
        workspaceId,
        steps:
          await this.recordAccessGroupPlanService.buildStepsAfterAccessGroupChanged(
            {
              workspaceId,
              step: {
                objectMetadataId,
                recordIds,
                fromRelatedObjectMetadataIds: [],
              },
              changedRecordIds: recordIds,
              transactionScope,
            },
          ),
        transactionScope,
        maxRecordsPerStep: afterCommit
          ? MAX_RECORDS_RECOMPUTED_IN_WRITE
          : Infinity,
      });

    afterCommit?.(() =>
      this.planRecompute({ workspaceId, steps: deferredSteps }),
    );
  }

  async planRecompute({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupInMemoryPlanStep[];
  }): Promise<void> {
    await this.recordAccessGroupPlanService.persistPlan({ workspaceId, steps });
  }
}
