/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { RecordAccessGroupMetadataMapsService } from 'src/engine/permissions/internal/access-group/services/record-access-group-metadata-maps.service';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { findRlsRuleRelationPredicatesToObject } from 'src/engine/permissions/internal/access-group/utils/find-rls-rule-relation-predicates-to-object.util';
import { isRlsRuleRelationAffectedByUpdate } from 'src/engine/permissions/internal/access-group/utils/is-rls-rule-relation-affected-by-update.util';
import { findRelationJoinColumnsOrThrow } from 'src/engine/permissions/internal/rls/utils/find-relation-join-columns-or-throw.util';
import { isRelatedRecordPathFollowed } from 'src/engine/permissions/internal/access-group/utils/is-related-record-path-followed.util';
import { type RelatedRecordPathFollowingQuery } from 'src/engine/permissions/internal/record-permission-repository/types/related-record-path-following-query.type';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

@Injectable()
export class RecordAccessGroupPropagationService {
  constructor(
    private readonly recordAccessGroupMetadataMapsService: RecordAccessGroupMetadataMapsService,
    private readonly recordAccessGroupRepository: RecordAccessGroupRepository,
  ) {}

  async findRelatedRecordsAfterRecordUpdated({
    workspaceId,
    objectMetadataId,
    writtenRecordIds,
    changedRecordIds,
    recordsBefore,
    updatedColumnNames,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    writtenRecordIds: string[];
    changedRecordIds: string[];
    recordsBefore: Record<string, unknown>[];
    updatedColumnNames?: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RelatedRecords[]> {
    return [
      ...(await this.findRecordsReferencingThroughRlsRuleRelations({
        workspaceId,
        objectMetadataId,
        recordIds: writtenRecordIds,
        recordsBefore,
        updatedColumnNames,
        transactionScope,
      })),
      ...(await this.findRecordsFollowingRelatedRecordPaths({
        workspaceId,
        objectMetadataId,
        changedRecordIds,
        writtenRecordIds,
        recordsBefore,
        transactionScope,
      })),
    ];
  }

  async findRelatedRecordsAfterAccessGroupChanged({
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
  }): Promise<RelatedRecords[]> {
    return this.findRecordsFollowingRelatedRecordPaths({
      workspaceId,
      objectMetadataId,
      changedRecordIds,
      writtenRecordIds: changedRecordIds,
      recordsBefore: [],
      fromRelatedObjectMetadataIds,
      transactionScope,
    });
  }

  async isObjectPropagating({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);

    return (
      isNonEmptyArray(
        findRlsRuleRelationPredicatesToObject({
          ...metadataMaps,
          objectMetadataId,
        }),
      ) ||
      isNonEmptyArray(
        this.findRelatedRecordPathsLeadingFromObject({
          metadataMaps,
          objectMetadataId,
        }),
      )
    );
  }

  private async findRecordsReferencingThroughRlsRuleRelations({
    workspaceId,
    objectMetadataId,
    recordIds,
    recordsBefore,
    updatedColumnNames,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    recordsBefore: Record<string, unknown>[];
    updatedColumnNames?: string[];
    transactionScope: RecordPermissionTransactionScope;
  }): Promise<RelatedRecords[]> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);
    const relationPredicates = findRlsRuleRelationPredicatesToObject({
      ...metadataMaps,
      objectMetadataId,
    });

    if (relationPredicates.length === 0) {
      return [];
    }

    const targetFlatObjectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: objectMetadataId,
      flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
    });
    const relatedRecords: RelatedRecords[] = [];

    const relationFieldMetadataIds = new Set(
      relationPredicates
        .map(({ relationFieldMetadataId }) => relationFieldMetadataId)
        .filter(isDefined),
    );

    for (const relationFieldMetadataId of relationFieldMetadataIds) {
      const relationFieldMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: relationFieldMetadataId,
        flatEntityMaps: metadataMaps.flatFieldMetadataMaps,
      });

      if (
        isDefined(updatedColumnNames) &&
        !isRlsRuleRelationAffectedByUpdate({
          relationFieldMetadata,
          comparedFieldMetadataIds: relationPredicates
            .filter(
              (predicate) =>
                predicate.relationFieldMetadataId === relationFieldMetadataId,
            )
            .map(({ fieldMetadataId }) => fieldMetadataId),
          updatedColumnNames,
          targetFlatObjectMetadata,
          flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
        })
      ) {
        continue;
      }

      const sourceFlatObjectMetadata =
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: relationFieldMetadata.objectMetadataId,
          flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
        });
      const { sourceColumnName, targetColumnName } =
        findRelationJoinColumnsOrThrow({
          relationFieldMetadata,
          flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
        });

      relatedRecords.push({
        objectMetadataId: sourceFlatObjectMetadata.id,
        recordIds: await this.recordAccessGroupRepository.findRelatedRecordIds({
          workspaceId,
          sourceFlatObjectMetadata,
          targetFlatObjectMetadata,
          sourceColumnName,
          targetColumnName,
          recordIds,
          recordsBefore,
          transactionScope,
        }),
      });
    }

    return relatedRecords;
  }

  private async findRecordsFollowingRelatedRecordPaths({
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

  private findRelatedRecordPathsLeadingFromObject({
    metadataMaps,
    objectMetadataId,
  }: {
    metadataMaps: Pick<
      RecordAccessGroupComputationMetadataMaps,
      'rolesRowLevelRulesSummary' | 'resolvedRelatedRecordPaths'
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
