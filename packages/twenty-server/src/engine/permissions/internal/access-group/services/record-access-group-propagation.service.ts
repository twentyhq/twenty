/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { MAX_RECORDS_RECOMPUTED_IN_WRITE } from 'src/engine/permissions/internal/access-group/constants/max-records-recomputed-in-write.constant';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { AccessGroupComputePlanService } from 'src/engine/permissions/internal/access-group/services/access-group-compute-plan.service';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupMetadataMapsService } from 'src/engine/permissions/internal/access-group/services/record-access-group-metadata-maps.service';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { isRelatedRecordPathFollowed } from 'src/engine/permissions/internal/access-group/utils/is-related-record-path-followed.util';
import { type RelatedRecordPathFollowingQuery } from 'src/engine/permissions/internal/record-permission-repository/types/related-record-path-following-query.type';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

@Injectable()
export class RecordAccessGroupPropagationService {
  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly accessGroupComputePlanService: AccessGroupComputePlanService,
    private readonly recordAccessGroupMetadataMapsService: RecordAccessGroupMetadataMapsService,
    private readonly recordAccessGroupRepository: RecordAccessGroupRepository,
  ) {}

  async recomputeRecordAccessGroupIdsOfRecordsAndFindFollowingRecords({
    workspaceId,
    objectMetadataId,
    recordIds,
    fromRelatedObjectMetadataIds = [],
  }: RelatedRecords & { workspaceId: string }): Promise<{
    followingRecords: RelatedRecords[];
    lockedRecordIds: string[];
  }> {
    const { changedRecordIds, lockedRecordIds } =
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
        {
          workspaceId,
          objectMetadataId,
          recordIds,
        },
      );

    return {
      followingRecords: await this.findRecordsFollowingRelatedRecordPaths({
        workspaceId,
        objectMetadataId,
        changedRecordIds,
        writtenRecordIds: changedRecordIds,
        recordsBefore: [],
        fromRelatedObjectMetadataIds,
      }),
      lockedRecordIds,
    };
  }

  async recomputeRecordsFollowingRelatedRecordPathsInWrite({
    workspaceId,
    objectMetadataId,
    recordIds,
    transactionScope,
  }: Pick<RelatedRecords, 'objectMetadataId' | 'recordIds'> & {
    workspaceId: string;
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<void> {
    const { afterCommit } = transactionScope;
    const recordsToPlan = await this.recomputeRelatedRecordsInWrite({
      workspaceId,
      relatedRecords: await this.findRecordsFollowingRelatedRecordPaths({
        workspaceId,
        objectMetadataId,
        changedRecordIds: recordIds,
        writtenRecordIds: recordIds,
        recordsBefore: [],
        transactionScope,
      }),
      transactionScope,
      maxRecordsRecomputedInWrite: isDefined(afterCommit)
        ? MAX_RECORDS_RECOMPUTED_IN_WRITE
        : Infinity,
    });

    if (isDefined(afterCommit) && isNonEmptyArray(recordsToPlan)) {
      afterCommit(() =>
        this.accessGroupComputePlanService.persistRecordSteps({
          workspaceId,
          relatedRecords: recordsToPlan,
        }),
      );
    }
  }

  async recomputeRelatedRecordsInWrite({
    workspaceId,
    relatedRecords,
    transactionScope,
    maxRecordsRecomputedInWrite = MAX_RECORDS_RECOMPUTED_IN_WRITE,
  }: {
    workspaceId: string;
    relatedRecords: RelatedRecords[];
    transactionScope: RecordPermissionTransactionScope;
    maxRecordsRecomputedInWrite?: number;
  }): Promise<RelatedRecords[]> {
    const recordsToPlan: RelatedRecords[] = [];

    for (const relatedRecordsOfObject of relatedRecords) {
      const {
        objectMetadataId,
        recordIds,
        fromRelatedObjectMetadataIds = [],
      } = relatedRecordsOfObject;

      if (recordIds.length > maxRecordsRecomputedInWrite) {
        recordsToPlan.push(relatedRecordsOfObject);
        continue;
      }

      const { changedRecordIds } =
        await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
          { workspaceId, objectMetadataId, recordIds, transactionScope },
        );

      recordsToPlan.push(
        ...(await this.recomputeRelatedRecordsInWrite({
          workspaceId,
          relatedRecords: await this.findRecordsFollowingRelatedRecordPaths({
            workspaceId,
            objectMetadataId,
            changedRecordIds,
            writtenRecordIds: changedRecordIds,
            recordsBefore: [],
            fromRelatedObjectMetadataIds,
            transactionScope,
          }),
          transactionScope,
          maxRecordsRecomputedInWrite,
        })),
      );
    }

    return recordsToPlan;
  }

  async findRecordsFollowingRelatedRecordPaths({
    workspaceId,
    objectMetadataId,
    changedRecordIds,
    writtenRecordIds,
    recordsBefore,
    fromRelatedObjectMetadataIds = [],
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    changedRecordIds: string[];
    writtenRecordIds: string[];
    recordsBefore: Record<string, unknown>[];
    fromRelatedObjectMetadataIds?: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<RelatedRecords[]> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);
    const followingQueries: RelatedRecordPathFollowingQuery[] = [];

    for (const resolvedPath of this.findRelatedRecordPathsLeadingFromObject({
      metadataMaps,
      objectMetadataId,
    })) {
      const { hops, targetObjectMetadataId } = resolvedPath;

      if (
        !isRelatedRecordPathFollowed({
          resolvedPath,
          objectMetadataId,
          fromRelatedObjectMetadataIds,
        })
      ) {
        continue;
      }

      for (const [hopIndex, writtenHop] of hops.entries()) {
        if (writtenHop.flatObjectMetadata.id !== objectMetadataId) {
          continue;
        }

        const isOnlyFollowedWhenChanged =
          hopIndex === 0 && writtenHop.sourceColumnName === 'id';
        const recordIds = isOnlyFollowedWhenChanged
          ? changedRecordIds
          : writtenRecordIds;
        const recordsBeforeWrite = isOnlyFollowedWhenChanged
          ? []
          : recordsBefore;

        if (recordIds.length === 0 && recordsBeforeWrite.length === 0) {
          continue;
        }

        followingQueries.push({
          targetFlatObjectMetadata: findFlatEntityByIdInFlatEntityMapsOrThrow({
            flatEntityId: targetObjectMetadataId,
            flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
          }),
          writtenHop,
          followingHops: hops.slice(hopIndex + 1),
          recordIds,
          recordsBefore: recordsBeforeWrite,
        });
      }
    }

    const followingRecords =
      await this.recordAccessGroupRepository.findRecordsFollowingRelatedRecordPaths(
        { workspaceId, followingQueries, transactionScope },
      );
    const followingObjectMetadataIds = [
      ...new Set(
        followingRecords.map(
          (followingRecord) => followingRecord.objectMetadataId,
        ),
      ),
    ];

    return followingObjectMetadataIds.map((followingObjectMetadataId) => ({
      objectMetadataId: followingObjectMetadataId,
      recordIds: [
        ...new Set(
          followingRecords
            .filter(
              (followingRecord) =>
                followingRecord.objectMetadataId === followingObjectMetadataId,
            )
            .map(({ id }) => id),
        ),
      ],
      fromRelatedObjectMetadataIds: [
        ...fromRelatedObjectMetadataIds,
        objectMetadataId,
      ],
    }));
  }

  async isObjectLeadingThroughRelatedRecordPath({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return isNonEmptyArray(
      this.findRelatedRecordPathsLeadingFromObject({
        metadataMaps:
          await this.recordAccessGroupMetadataMapsService.find(workspaceId),
        objectMetadataId,
      }),
    );
  }

  private findRelatedRecordPathsLeadingFromObject({
    metadataMaps,
    objectMetadataId,
  }: {
    metadataMaps: Pick<
      RecordAccessGroupComputationMetadataMaps,
      'rolesPermissions' | 'resolvedRelatedRecordPaths'
    >;
    objectMetadataId: string;
  }): ResolvedRelatedRecordPath[] {
    return metadataMaps.resolvedRelatedRecordPaths.filter(
      (resolvedPath) =>
        resolvedPath.hops.some(
          ({ flatObjectMetadata }) =>
            flatObjectMetadata.id === objectMetadataId,
        ) &&
        findRelatedRecordPathsFeedingAccessGroups({
          ...metadataMaps,
          objectMetadataId: resolvedPath.targetObjectMetadataId,
        }).includes(resolvedPath),
    );
  }
}
