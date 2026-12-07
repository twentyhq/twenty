/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupInMemoryPlanExecutorService } from 'src/engine/permissions/internal/access-group/services/record-access-group-in-memory-plan-executor.service';
import { RecordAccessGroupPlanBuilderService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan-builder.service';
import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { type RecordAccessGroupInMemoryPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-in-memory-plan-step.type';
import { type RecordAccessGroupPlanBeforeRecordDeleted } from 'src/engine/permissions/types/record-access-group-plan-before-record-deleted.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

@Injectable()
export class RecordAccessGroupWriteService {
  constructor(
    private readonly recordAccessGroupPlanBuilderService: RecordAccessGroupPlanBuilderService,
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
    private readonly recordAccessGroupInMemoryPlanExecutorService: RecordAccessGroupInMemoryPlanExecutorService,
  ) {}

  async isWriteTransactionRequired(input: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupPlanBuilderService.isWriteTransactionRequired(
      input,
    );
  }

  async isRecordsBeforeWriteRequired(input: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupPlanBuilderService.isRecordsBeforeWriteRequired(
      input,
    );
  }

  async buildPlanBeforeRecordDeleted(input: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    recordsBefore: Record<string, unknown>[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupPlanBeforeRecordDeleted> {
    return this.recordAccessGroupPlanBuilderService.buildPlanBeforeRecordDeleted(
      input,
    );
  }

  async recomputeAfterWrite({
    workspaceId,
    objectMetadataId,
    writtenRecordIds,
    isRecomputingWrittenRecords,
    recordsBefore,
    updatedColumnNames,
    planBeforeRecordDeleted,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    writtenRecordIds: string[];
    isRecomputingWrittenRecords: boolean;
    recordsBefore: Record<string, unknown>[];
    updatedColumnNames?: string[];
    planBeforeRecordDeleted?: RecordAccessGroupPlanBeforeRecordDeleted;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupInMemoryPlanStep[]> {
    const plan =
      planBeforeRecordDeleted ??
      (await this.recordAccessGroupPlanBuilderService.buildPlanAfterRecordUpdated(
        {
          workspaceId,
          objectMetadataId,
          writtenRecordIds,
          isRecomputingWrittenRecords,
          recordsBefore,
          updatedColumnNames,
          transactionScope,
        },
      ));

    return this.recordAccessGroupInMemoryPlanExecutorService.executePlan({
      workspaceId,
      steps: plan,
      transactionScope,
    });
  }

  async planObjectsRecompute({
    workspaceId,
    objectMetadataIds,
  }: {
    workspaceId: string;
    objectMetadataIds: string[];
  }): Promise<void> {
    await this.recordAccessGroupPlanService.persistRuleChangePlan({
      workspaceId,
      steps: objectMetadataIds.map((objectMetadataId) => ({
        objectMetadataId,
      })),
    });
  }

  async recomputeRecords({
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
    if (recordIds.length === 0) {
      return;
    }

    await this.executePlanWithinTransaction({
      workspaceId,
      steps:
        await this.recordAccessGroupPlanBuilderService.buildPlanAfterRecordUpdated(
          {
            workspaceId,
            objectMetadataId,
            writtenRecordIds: recordIds,
            isRecomputingWrittenRecords: true,
            recordsBefore: [],
            transactionScope,
          },
        ),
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
    await this.executePlanWithinTransaction({
      workspaceId,
      steps:
        await this.recordAccessGroupPlanBuilderService.buildStepsAfterAccessGroupChanged(
          {
            workspaceId,
            objectMetadataId,
            changedRecordIds: recordIds,
            fromRelatedObjectMetadataIds: [],
            transactionScope,
          },
        ),
      transactionScope,
    });
  }

  async persistPlan({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupInMemoryPlanStep[];
  }): Promise<void> {
    await this.recordAccessGroupPlanService.persistPlan({ workspaceId, steps });
  }

  private async executePlanWithinTransaction({
    workspaceId,
    steps,
    transactionScope,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupInMemoryPlanStep[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const { afterCommit } = transactionScope;
    const deferredSteps =
      await this.recordAccessGroupInMemoryPlanExecutorService.executePlan({
        workspaceId,
        steps,
        transactionScope,
        maxRecordsPerStep: afterCommit
          ? MAX_RECORDS_RECOMPUTED_IN_WRITE
          : Infinity,
      });

    if (isDefined(afterCommit)) {
      afterCommit(() =>
        this.persistPlan({ workspaceId, steps: deferredSteps }),
      );

      return;
    }

    await this.persistPlan({ workspaceId, steps: deferredSteps });
  }
}
