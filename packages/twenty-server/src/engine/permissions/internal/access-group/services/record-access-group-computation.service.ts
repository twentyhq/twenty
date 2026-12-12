/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import {
  ACCESS_GROUP_SYNC_LOCK_OPTIONS,
  buildAccessGroupSyncLockKey,
} from 'src/engine/permissions/internal/access-group/constants/access-group-sync-lock.constant';
import { type RecordsToRecompute } from 'src/engine/permissions/internal/access-group/types/records-to-recompute.type';
import { type AccessGroup } from 'src/engine/permissions/internal/access-group/types/access-group.type';
import { findAccessGroupValueLookups } from 'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util';
import { buildRecordAccessGroupSQLConditions } from 'src/engine/permissions/internal/access-group/utils/build-record-access-group-sql-conditions.util';
import { buildAccessGroupValueLookupIdsExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-access-group-value-lookup-ids-expression.util';
import { RECOMPUTE_BATCH_SIZE } from 'src/engine/permissions/internal/access-group/constants/recompute-batch-size.constant';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { buildAccessGroupIdChangesRecordSQLCondition } from 'src/engine/permissions/internal/record-permission-repository/utils/build-access-group-id-changes-record-sql-condition.util';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { AccessGroupReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group-read.repository';
import { AccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group.repository';
import { isObjectRestrictedByRecordAccessGroups } from 'src/engine/permissions/internal/access-group/utils/is-object-restricted-by-record-access-groups.util';
import { isRecordUpdateAffectingAccessGroupsOfWrittenRecords } from 'src/engine/permissions/internal/access-group/utils/is-record-update-affecting-access-groups-of-written-records.util';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { RecordAccessGroupMetadataMapsService } from 'src/engine/permissions/internal/access-group/services/record-access-group-metadata-maps.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';

type RecomputeInputs = {
  flatObjectMetadata: FlatObjectMetadata;
  feedingRelatedRecordPaths: ResolvedRelatedRecordPath[];
  accessGroups: AccessGroup[];
};

@Injectable()
export class RecordAccessGroupComputationService {
  constructor(
    private readonly cacheLockService: CacheLockService,
    private readonly accessGroupRepository: AccessGroupRepository,
    private readonly accessGroupReadRepository: AccessGroupReadRepository,
    private readonly recordAccessGroupRepository: RecordAccessGroupRepository,
    private readonly recordAccessGroupMetadataMapsService: RecordAccessGroupMetadataMapsService,
    private readonly metricsService: MetricsService,
  ) {}

  async recomputeRecordAccessGroupIdsOfAllObjectRecords({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<void> {
    const recordsToRecompute = await this.findRecordsToRecompute({
      workspaceId,
      objectMetadataId,
    });

    if (!isDefined(recordsToRecompute)) {
      return;
    }

    let recordIds = await this.findRecordIdsToRecompute({
      workspaceId,
      recordsToRecompute,
      afterRecordId: null,
    });

    while (isNonEmptyArray(recordIds)) {
      await this.recomputeRecordAccessGroupIdsOfRecords({
        workspaceId,
        objectMetadataId,
        recordIds,
      });
      recordIds = await this.findRecordIdsToRecompute({
        workspaceId,
        recordsToRecompute,
        afterRecordId: recordIds[recordIds.length - 1],
      });
    }
  }

  async findRecordsToRecompute({
    workspaceId,
    objectMetadataId,
    accessGroupIdChanges,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    accessGroupIdChanges?: {
      addedGroupHashes: string[];
      removedCompactIds: number[];
    };
  }): Promise<RecordsToRecompute | undefined> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.findAfterMarkingLocalCacheStale(
        workspaceId,
      );

    if (
      !isObjectRestrictedByRecordAccessGroups({
        ...metadataMaps,
        objectMetadataId,
      })
    ) {
      return undefined;
    }

    const { flatObjectMetadata, feedingRelatedRecordPaths, accessGroups } =
      await this.findRecomputeInputs({
        workspaceId,
        objectMetadataId,
        metadataMaps,
      });

    if (!isDefined(accessGroupIdChanges)) {
      return {
        objectMetadataId,
        flatObjectMetadata,
        recordSQLCondition: undefined,
      };
    }

    const addedCompactIds = isNonEmptyArray(
      accessGroupIdChanges.addedGroupHashes,
    )
      ? await this.cacheLockService.withLock(
          () =>
            this.accessGroupReadRepository.findCompactIdsByGroupHashes({
              workspaceId,
              groupHashes: accessGroupIdChanges.addedGroupHashes,
            }),
          buildAccessGroupSyncLockKey(workspaceId),
          ACCESS_GROUP_SYNC_LOCK_OPTIONS,
        )
      : [];

    return {
      objectMetadataId,
      flatObjectMetadata,
      recordSQLCondition: buildAccessGroupIdChangesRecordSQLCondition({
        workspaceId,
        flatObjectMetadata,
        addedCompactIds,
        removedCompactIds: accessGroupIdChanges.removedCompactIds,
        resolvedRelatedRecordPaths: feedingRelatedRecordPaths,
        accessGroups,
        metadataMaps,
      }),
    };
  }

  async findRecordIdsToRecompute({
    workspaceId,
    recordsToRecompute,
    afterRecordId,
  }: {
    workspaceId: string;
    recordsToRecompute: RecordsToRecompute;
    afterRecordId: string | null;
  }): Promise<string[]> {
    return this.recordAccessGroupRepository.findRecordIds({
      workspaceId,
      flatObjectMetadata: recordsToRecompute.flatObjectMetadata,
      afterRecordId,
      limit: RECOMPUTE_BATCH_SIZE,
      recordSQLCondition: recordsToRecompute.recordSQLCondition,
    });
  }

  async recomputeRecordAccessGroupIdsOfRecords({
    workspaceId,
    objectMetadataId,
    recordIds,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<{ changedRecordIds: string[]; lockedRecordIds: string[] }> {
    if (recordIds.length === 0) {
      return { changedRecordIds: [], lockedRecordIds: [] };
    }

    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);

    if (
      !isObjectRestrictedByRecordAccessGroups({
        ...metadataMaps,
        objectMetadataId,
      })
    ) {
      return { changedRecordIds: [], lockedRecordIds: [] };
    }

    this.metricsService.incrementCounterBy({
      key: MetricsKeys.AccessGroupRecomputeRecords,
      amount: recordIds.length,
      attributes: {
        mode: isDefined(transactionScope) ? 'in_write' : 'background',
      },
    });

    const { flatObjectMetadata, feedingRelatedRecordPaths, accessGroups } =
      await this.findRecomputeInputs({
        workspaceId,
        objectMetadataId,
        metadataMaps,
        transactionScope,
      });
    const accessGroupValueLookups = findAccessGroupValueLookups({
      flatObjectMetadata,
      metadataMaps,
    });
    const lookupRuleShapeHashes = new Set(
      accessGroupValueLookups.map(({ ruleShapeHash }) => ruleShapeHash),
    );

    return this.recordAccessGroupRepository.updateRecordAccessGroupIds({
      workspaceId,
      flatObjectMetadata,
      recordAccessGroupSQLConditions: buildRecordAccessGroupSQLConditions({
        flatObjectMetadata,
        metadataMaps,
        accessGroups: accessGroups.filter(
          (accessGroup) =>
            accessGroup.objectMetadataId === objectMetadataId &&
            !lookupRuleShapeHashes.has(accessGroup.ruleShapeHash),
        ),
      }),
      accessGroupValueLookupIdsSQLConditions: accessGroupValueLookups.map(
        (lookup, lookupIndex) =>
          buildAccessGroupValueLookupIdsExpression({
            workspaceId,
            flatObjectMetadata,
            metadataMaps,
            lookup,
            lookupIndex,
            accessGroups,
          }),
      ),
      resolvedRelatedRecordPaths: feedingRelatedRecordPaths,
      metadataMaps,
      recordIds,
      transactionScope,
    });
  }

  private async findRecomputeInputs({
    workspaceId,
    objectMetadataId,
    metadataMaps,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    metadataMaps: RecordAccessGroupComputationMetadataMaps;
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<RecomputeInputs> {
    const feedingRelatedRecordPaths = findRelatedRecordPathsFeedingAccessGroups(
      { ...metadataMaps, objectMetadataId },
    );

    return {
      flatObjectMetadata: findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: objectMetadataId,
        flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
      }),
      feedingRelatedRecordPaths,
      accessGroups: await this.findAccessGroupsOfObjects({
        workspaceId,
        objectMetadataIds: [
          objectMetadataId,
          ...feedingRelatedRecordPaths
            .filter(({ isInherent }) => !isInherent)
            .map(({ sourceFlatObjectMetadata }) => sourceFlatObjectMetadata.id),
        ],
        transactionScope,
      }),
    };
  }

  async isObjectRestrictedByRecordAccessGroups({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return isObjectRestrictedByRecordAccessGroups({
      ...(await this.recordAccessGroupMetadataMapsService.find(workspaceId)),
      objectMetadataId,
    });
  }

  async isRecordUpdateAffectingAccessGroupsOfWrittenRecords({
    workspaceId,
    objectMetadataId,
    updatedColumnNames,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    updatedColumnNames: string[];
  }): Promise<boolean> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);

    return isRecordUpdateAffectingAccessGroupsOfWrittenRecords({
      metadataMaps,
      objectMetadataId,
      updatedColumnNames,
    });
  }

  private findAccessGroupsOfObjects({
    workspaceId,
    objectMetadataIds,
    transactionScope,
  }: {
    workspaceId: string;
    objectMetadataIds: string[];
    transactionScope?: RecordPermissionTransactionScope;
  }): Promise<AccessGroup[]> {
    if (isDefined(transactionScope)) {
      return this.accessGroupRepository.findAccessGroupsOfObjects({
        workspaceId,
        objectMetadataIds,
        transactionScope,
      });
    }

    // The sync stores its plan before writing groups, so they are read once its writes are done
    return this.cacheLockService.withLock(
      () =>
        this.accessGroupRepository.findAccessGroupsOfObjects({
          workspaceId,
          objectMetadataIds,
        }),
      buildAccessGroupSyncLockKey(workspaceId),
      ACCESS_GROUP_SYNC_LOCK_OPTIONS,
    );
  }
}
