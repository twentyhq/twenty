/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPlanExecutorService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan-executor.service';
import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

@Injectable()
export class RecordAccessGroupWriteService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
    private readonly recordAccessGroupPlanExecutorService: RecordAccessGroupPlanExecutorService,
  ) {}

  async isWriteTransactionRequired({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupComputationService.isObjectUsingRecordAccessGroups(
      { workspaceId, objectMetadataId },
    );
  }

  async isRecordsBeforeWriteRequired({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupPropagationService.isObjectPropagating({
      workspaceId,
      objectMetadataId,
    });
  }

  async findRelatedRecordsBeforeDelete({
    workspaceId,
    objectMetadataId,
    recordIds,
    recordsBefore,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    recordsBefore: Record<string, unknown>[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RelatedRecords[]> {
    return this.recordAccessGroupPropagationService.findRelatedRecordsAfterWrite(
      {
        workspaceId,
        objectMetadataId,
        writtenRecordIds: recordIds,
        changedRecordIds: recordIds,
        recordsBefore,
        transactionScope,
      },
    );
  }

  async recomputeAfterWrite({
    workspaceId,
    objectMetadataId,
    writtenRecordIds,
    isRecomputingWrittenRecords,
    recordsBefore,
    updatedColumnNames,
    relatedRecordsBeforeDelete,
    isInTransaction,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    writtenRecordIds: string[];
    isRecomputingWrittenRecords: boolean;
    recordsBefore: Record<string, unknown>[];
    updatedColumnNames?: string[];
    relatedRecordsBeforeDelete?: RelatedRecords[];
    isInTransaction: boolean;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupPlanRecordStep[]> {
    const isRecomputingInWrite =
      isRecomputingWrittenRecords &&
      writtenRecordIds.length <= MAX_RECORDS_RECOMPUTED_IN_WRITE;

    const { changedRecordIds } = isRecomputingInWrite
      ? await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
          {
            workspaceId,
            objectMetadataId,
            recordIds: writtenRecordIds,
            transactionScope,
          },
        )
      : { changedRecordIds: [] };

    const relatedRecords =
      relatedRecordsBeforeDelete ??
      (await this.recordAccessGroupPropagationService.findRelatedRecordsAfterWrite(
        {
          workspaceId,
          objectMetadataId,
          writtenRecordIds,
          changedRecordIds: isRecomputingWrittenRecords
            ? changedRecordIds
            : writtenRecordIds,
          recordsBefore,
          updatedColumnNames,
          transactionScope,
        },
      ));

    const plan = buildRecordPlanSteps([
      ...(isRecomputingWrittenRecords && !isRecomputingInWrite
        ? [{ objectMetadataId, recordIds: writtenRecordIds }]
        : []),
      ...relatedRecords,
    ]);

    if (!isInTransaction) {
      return plan;
    }

    return this.recordAccessGroupPlanExecutorService.executePlanInWrite({
      workspaceId,
      steps: plan,
      transactionScope,
    });
  }

  async recomputeRelatedRecordsAfterSystemWrite({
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
    const plan = buildRecordPlanSteps(
      await this.recordAccessGroupPropagationService.findRelatedRecordsAfterRecompute(
        {
          workspaceId,
          objectMetadataId,
          changedRecordIds: recordIds,
          fromRelatedObjectMetadataIds: [],
          transactionScope,
        },
      ),
    );
    const deferredSteps =
      await this.recordAccessGroupPlanExecutorService.executePlanInWrite({
        workspaceId,
        steps: plan,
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
    steps: RecordAccessGroupPlanRecordStep[];
  }): Promise<void> {
    const stepsToPlan: RecordAccessGroupPlanRecordStep[] = [];

    for (const step of steps) {
      if (
        await this.recordAccessGroupComputationService.isObjectUsingRecordAccessGroups(
          { workspaceId, objectMetadataId: step.objectMetadataId },
        )
      ) {
        stepsToPlan.push(step);
      }
    }

    await this.recordAccessGroupPlanService.persistPlan({
      workspaceId,
      steps: stepsToPlan,
    });
  }
}
