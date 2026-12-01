/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { AccessGroupComputePlanService } from 'src/engine/permissions/internal/access-group/services/access-group-compute-plan.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

@Injectable()
export class RecordAccessGroupWriteService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly accessGroupComputePlanService: AccessGroupComputePlanService,
  ) {}

  async isWriteTransactionRequired({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return await this.recordAccessGroupComputationService.isObjectUsingRecordAccessGroups(
      {
        workspaceId,
        objectMetadataId,
      },
    );
  }

  async isRecordsBeforeWriteRequired({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return (
      (await this.recordAccessGroupComputationService.isObjectReferencedByRlsRuleRelation(
        {
          workspaceId,
          objectMetadataId,
        },
      )) ||
      (await this.recordAccessGroupPropagationService.isObjectLeadingThroughRelatedRecordPath(
        {
          workspaceId,
          objectMetadataId,
        },
      ))
    );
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
    return [
      ...(await this.recordAccessGroupComputationService.findRelatedRecords({
        workspaceId,
        objectMetadataId,
        recordIds,
        recordsBefore,
        transactionScope,
      })),
      ...(await this.recordAccessGroupPropagationService.findRecordsFollowingRelatedRecordPaths(
        {
          workspaceId,
          objectMetadataId,
          changedRecordIds: recordIds,
          writtenRecordIds: recordIds,
          recordsBefore,
          transactionScope,
        },
      )),
    ];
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
  }): Promise<RelatedRecords[]> {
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
    const relatedRecords = relatedRecordsBeforeDelete ?? [
      ...(await this.recordAccessGroupComputationService.findRelatedRecords({
        workspaceId,
        objectMetadataId,
        recordIds: writtenRecordIds,
        recordsBefore,
        updatedColumnNames,
        transactionScope,
      })),
      ...(await this.recordAccessGroupPropagationService.findRecordsFollowingRelatedRecordPaths(
        {
          workspaceId,
          objectMetadataId,
          changedRecordIds: isRecomputingWrittenRecords
            ? changedRecordIds
            : writtenRecordIds,
          writtenRecordIds,
          recordsBefore,
          transactionScope,
        },
      )),
    ];

    const recordsToPlan = isInTransaction
      ? await this.recordAccessGroupPropagationService.recomputeRelatedRecordsInWrite(
          { workspaceId, relatedRecords, transactionScope },
        )
      : relatedRecords;

    return isRecomputingWrittenRecords && !isRecomputingInWrite
      ? [{ objectMetadataId, recordIds: writtenRecordIds }, ...recordsToPlan]
      : recordsToPlan;
  }

  async planRecompute({
    workspaceId,
    relatedRecords,
  }: {
    workspaceId: string;
    relatedRecords: RelatedRecords[];
  }): Promise<void> {
    const recordsToPlan: RelatedRecords[] = [];

    for (const relatedRecordsOfObject of relatedRecords) {
      if (
        await this.recordAccessGroupComputationService.isObjectUsingRecordAccessGroups(
          {
            workspaceId,
            objectMetadataId: relatedRecordsOfObject.objectMetadataId,
          },
        )
      ) {
        recordsToPlan.push(relatedRecordsOfObject);
      }
    }

    await this.accessGroupComputePlanService.persistRecordSteps({
      workspaceId,
      relatedRecords: recordsToPlan,
    });
  }
}
