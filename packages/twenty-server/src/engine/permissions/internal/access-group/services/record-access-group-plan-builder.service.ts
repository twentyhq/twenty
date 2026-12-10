/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type RecordAccessGroupInMemoryPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-in-memory-plan-step.type';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

@Injectable()
export class RecordAccessGroupPlanBuilderService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
  ) {}

  async isWriteTransactionRequired({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return this.recordAccessGroupComputationService.isObjectRestrictedByRecordAccessGroups(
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

  async buildPlanAfterRecordUpdated({
    workspaceId,
    objectMetadataId,
    writtenRecordIds,
    isRecomputingWrittenRecords,
    recordsBefore,
    updatedColumnNames,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    writtenRecordIds: string[];
    isRecomputingWrittenRecords: boolean;
    recordsBefore: Record<string, unknown>[];
    updatedColumnNames?: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupInMemoryPlanStep[]> {
    const shouldSkipWrittenRecordsRecompute =
      isRecomputingWrittenRecords &&
      isDefined(updatedColumnNames) &&
      !(await this.recordAccessGroupComputationService.isRecordUpdateAffectingAccessGroupsOfWrittenRecords(
        { workspaceId, objectMetadataId, updatedColumnNames },
      ));

    if (shouldSkipWrittenRecordsRecompute) {
      return this.buildStepsAfterRecordUpdated({
        workspaceId,
        objectMetadataId,
        writtenRecordIds,
        changedRecordIds: [],
        recordsBefore,
        updatedColumnNames,
        transactionScope,
      });
    }

    if (
      isRecomputingWrittenRecords &&
      writtenRecordIds.length <= MAX_RECORDS_RECOMPUTED_IN_WRITE &&
      (await this.recordAccessGroupComputationService.isObjectRestrictedByRecordAccessGroups(
        { workspaceId, objectMetadataId },
      ))
    ) {
      return buildRecordPlanSteps([
        { objectMetadataId, recordIds: writtenRecordIds },
      ]).map((step) => ({
        ...step,
        writtenRecords: { recordsBefore, updatedColumnNames },
      }));
    }

    return [
      ...(isRecomputingWrittenRecords
        ? buildRecordPlanSteps([
            { objectMetadataId, recordIds: writtenRecordIds },
          ])
        : []),
      ...(await this.buildStepsAfterRecordUpdated({
        workspaceId,
        objectMetadataId,
        writtenRecordIds,
        changedRecordIds: isRecomputingWrittenRecords ? [] : writtenRecordIds,
        recordsBefore,
        updatedColumnNames,
        transactionScope,
      })),
    ];
  }

  async buildPlanBeforeRecordDeleted({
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
  }): Promise<RecordAccessGroupPlanRecordStep[]> {
    return this.buildStepsAfterRecordUpdated({
      workspaceId,
      objectMetadataId,
      writtenRecordIds: recordIds,
      changedRecordIds: recordIds,
      recordsBefore,
      transactionScope,
    });
  }

  async buildStepsAfterAccessGroupChanged({
    workspaceId,
    objectMetadataId,
    changedRecordIds,
    fromRelatedObjectMetadataIds,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    changedRecordIds: string[];
    fromRelatedObjectMetadataIds: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupPlanRecordStep[]> {
    return buildRecordPlanSteps(
      await this.recordAccessGroupPropagationService.findRelatedRecordsAfterAccessGroupChanged(
        {
          workspaceId,
          objectMetadataId,
          changedRecordIds,
          fromRelatedObjectMetadataIds,
          transactionScope,
        },
      ),
    );
  }

  async buildNextSteps({
    workspaceId,
    step: {
      objectMetadataId,
      recordIds,
      fromRelatedObjectMetadataIds,
      writtenRecords,
    },
    changedRecordIds,
    transactionScope,
  }: {
    workspaceId: string;
    step: RecordAccessGroupInMemoryPlanStep;
    changedRecordIds: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<RecordAccessGroupPlanRecordStep[]> {
    if (isDefined(writtenRecords) && isDefined(transactionScope)) {
      return this.buildStepsAfterRecordUpdated({
        workspaceId,
        objectMetadataId,
        writtenRecordIds: recordIds,
        changedRecordIds,
        recordsBefore: writtenRecords.recordsBefore,
        updatedColumnNames: writtenRecords.updatedColumnNames,
        transactionScope,
      });
    }

    return this.buildStepsAfterAccessGroupChanged({
      workspaceId,
      objectMetadataId,
      changedRecordIds,
      fromRelatedObjectMetadataIds,
      transactionScope,
    });
  }

  private async buildStepsAfterRecordUpdated(
    input: Parameters<
      RecordAccessGroupPropagationService['findRelatedRecordsAfterRecordUpdated']
    >[0],
  ): Promise<RecordAccessGroupPlanRecordStep[]> {
    return buildRecordPlanSteps(
      await this.recordAccessGroupPropagationService.findRelatedRecordsAfterRecordUpdated(
        input,
      ),
    );
  }
}
