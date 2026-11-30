/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import {
  ACCESS_GROUP_SYNC_LOCK_OPTIONS,
  buildAccessGroupSyncLockKey,
} from 'src/engine/permissions/internal/access-group/constants/access-group-sync-lock.constant';
import { type AccessGroup } from 'src/engine/permissions/internal/access-group/types/access-group.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';
import { findAccessGroupValueLookups } from 'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util';
import { buildRecordAccessGroupSQLConditions } from 'src/engine/permissions/internal/access-group/utils/build-record-access-group-sql-conditions.util';
import { buildAccessGroupValueLookupIdsExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-access-group-value-lookup-ids-expression.util';
import { RECOMPUTE_BATCH_SIZE } from 'src/engine/permissions/internal/access-group/constants/recompute-batch-size.constant';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { buildAccessGroupIdChangesRecordSQLCondition } from 'src/engine/permissions/internal/record-permission-repository/utils/build-access-group-id-changes-record-sql-condition.util';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { AccessGroupReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group-read.repository';
import { AccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/access-group.repository';
import { findRlsRuleRelationPredicatesToObject } from 'src/engine/permissions/internal/access-group/utils/find-rls-rule-relation-predicates-to-object.util';
import { findRelationJoinColumnsOrThrow } from 'src/engine/permissions/internal/rls/utils/find-relation-join-columns-or-throw.util';
import { isRlsRuleRelationAffectedByUpdate } from 'src/engine/permissions/internal/access-group/utils/is-rls-rule-relation-affected-by-update.util';
import { isObjectUsingRecordAccessGroups } from 'src/engine/permissions/internal/access-group/utils/is-object-using-record-access-groups.util';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { RecordAccessGroupMetadataMapsService } from 'src/engine/permissions/internal/access-group/services/record-access-group-metadata-maps.service';
import { AccessGroupPropagationPlanService } from 'src/engine/permissions/internal/access-group/services/access-group-propagation-plan.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

type RecomputeInputs = {
  flatObjectMetadata: FlatObjectMetadata;
  feedingRelatedRecordPaths: ResolvedRelatedRecordPath[];
  accessGroups: AccessGroup[];
};

const MAX_LOCKED_RECORDS_ATTEMPTS = 5;
const LOCKED_RECORDS_RETRY_DELAY_MILLISECONDS = 2_000;

@Injectable()
export class RecordAccessGroupComputationService {
  constructor(
    private readonly cacheLockService: CacheLockService,
    private readonly accessGroupRepository: AccessGroupRepository,
    private readonly accessGroupReadRepository: AccessGroupReadRepository,
    private readonly recordAccessGroupRepository: RecordAccessGroupRepository,
    private readonly recordAccessGroupMetadataMapsService: RecordAccessGroupMetadataMapsService,
    private readonly accessGroupPropagationPlanService: AccessGroupPropagationPlanService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly metricsService: MetricsService,
  ) {}

  async recomputeRecordAccessGroupIdsOfAllObjectRecords({
    workspaceId,
    objectMetadataId,
    afterRecordId = null,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    afterRecordId?: string | null;
  }): Promise<void> {
    await this.recomputeRecordAccessGroupIdsOfMatchingRecords({
      workspaceId,
      objectMetadataId,
      afterRecordId,
      buildRecordSQLCondition: () => undefined,
    });
  }

  async recomputeRecordAccessGroupIdsAffectedByAccessGroupIdChanges({
    workspaceId,
    objectMetadataId,
    addedGroupHashes,
    removedCompactIds,
    afterRecordId = null,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    addedGroupHashes: string[];
    removedCompactIds: number[];
    afterRecordId?: string | null;
  }): Promise<void> {
    const addedCompactIds = isNonEmptyArray(addedGroupHashes)
      ? await this.cacheLockService.withLock(
          () =>
            this.accessGroupReadRepository.findCompactIdsByGroupHashes({
              workspaceId,
              groupHashes: addedGroupHashes,
            }),
          buildAccessGroupSyncLockKey(workspaceId),
          ACCESS_GROUP_SYNC_LOCK_OPTIONS,
        )
      : [];

    await this.recomputeRecordAccessGroupIdsOfMatchingRecords({
      workspaceId,
      objectMetadataId,
      afterRecordId,
      buildRecordSQLCondition: ({
        flatObjectMetadata,
        metadataMaps,
        feedingRelatedRecordPaths,
        accessGroups,
      }) =>
        buildAccessGroupIdChangesRecordSQLCondition({
          workspaceId,
          flatObjectMetadata,
          addedCompactIds,
          removedCompactIds,
          resolvedRelatedRecordPaths: feedingRelatedRecordPaths,
          accessGroups,
          metadataMaps,
        }),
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
  }): Promise<string[]> {
    if (recordIds.length === 0) {
      return [];
    }

    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);

    if (
      !isObjectUsingRecordAccessGroups({ ...metadataMaps, objectMetadataId })
    ) {
      return [];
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

    const updateRecordAccessGroupIds = ({
      recordIdsToUpdate,
      isSkippingLockedRecords,
    }: {
      recordIdsToUpdate: string[];
      isSkippingLockedRecords: boolean;
    }) =>
      this.recordAccessGroupRepository.updateRecordAccessGroupIds({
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
        recordIds: recordIdsToUpdate,
        isSkippingLockedRecords,
        transactionScope,
      });

    if (isDefined(transactionScope)) {
      const { updatedRecordIds } = await updateRecordAccessGroupIds({
        recordIdsToUpdate: recordIds,
        isSkippingLockedRecords: false,
      });

      return updatedRecordIds;
    }

    const changedRecordIds: string[] = [];
    let lockedRecordIds = recordIds;

    for (let attempt = 1; attempt <= MAX_LOCKED_RECORDS_ATTEMPTS; attempt++) {
      if (attempt > 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, LOCKED_RECORDS_RETRY_DELAY_MILLISECONDS),
        );
      }

      const { updatedRecordIds, skippedRecordIds } =
        await updateRecordAccessGroupIds({
          recordIdsToUpdate: lockedRecordIds,
          isSkippingLockedRecords: true,
        });

      changedRecordIds.push(...updatedRecordIds);
      lockedRecordIds = skippedRecordIds;

      if (!isNonEmptyArray(lockedRecordIds)) {
        return changedRecordIds;
      }
    }

    this.exceptionHandlerService.captureExceptions(
      [
        new PermissionsException(
          `Record access group recompute gave up on ${lockedRecordIds.length} record(s) of object ${objectMetadataId} still locked after ${MAX_LOCKED_RECORDS_ATTEMPTS} attempts`,
          PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED,
        ),
      ],
      { workspace: { id: workspaceId } },
    );

    return changedRecordIds;
  }

  private async recomputeRecordAccessGroupIdsOfMatchingRecords({
    workspaceId,
    objectMetadataId,
    afterRecordId,
    buildRecordSQLCondition,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    afterRecordId: string | null;
    buildRecordSQLCondition: (
      recomputeInputs: RecomputeInputs & {
        metadataMaps: RecordAccessGroupComputationMetadataMaps;
      },
    ) => SQLCondition | undefined;
  }): Promise<void> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.findAfterMarkingLocalCacheStale(
        workspaceId,
      );

    if (
      !isObjectUsingRecordAccessGroups({ ...metadataMaps, objectMetadataId })
    ) {
      return;
    }

    const recomputeInputs = await this.findRecomputeInputs({
      workspaceId,
      objectMetadataId,
      metadataMaps,
    });
    const recordSQLCondition = buildRecordSQLCondition({
      ...recomputeInputs,
      metadataMaps,
    });
    const findNextRecordIds = (nextAfterRecordId: string | null) =>
      this.recordAccessGroupRepository.findRecordIds({
        workspaceId,
        flatObjectMetadata: recomputeInputs.flatObjectMetadata,
        afterRecordId: nextAfterRecordId,
        limit: RECOMPUTE_BATCH_SIZE,
        recordSQLCondition,
      });

    let recordIds = await findNextRecordIds(afterRecordId);

    while (isNonEmptyArray(recordIds)) {
      const lastRecordId = recordIds[recordIds.length - 1];

      await this.recomputeRecordAccessGroupIdsOfRecords({
        workspaceId,
        objectMetadataId,
        recordIds,
      });
      await this.accessGroupPropagationPlanService.trackComputedRecords({
        workspaceId,
        recordCount: recordIds.length,
        afterRecordId: lastRecordId,
      });

      recordIds = await findNextRecordIds(lastRecordId);
    }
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

  async planRecomputeRecordAccessGroupIdsOfRecords({
    workspaceId,
    relatedRecords,
  }: {
    workspaceId: string;
    relatedRecords: RelatedRecords[];
  }): Promise<void> {
    this.metricsService.incrementCounterBy({
      key: MetricsKeys.AccessGroupRecomputeRecordsQueued,
      amount: relatedRecords.reduce(
        (recordCount, { recordIds }) => recordCount + recordIds.length,
        0,
      ),
    });

    await this.accessGroupPropagationPlanService.persistRecordSteps({
      workspaceId,
      relatedRecords,
    });
  }

  async isObjectUsingRecordAccessGroups({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    return isObjectUsingRecordAccessGroups({
      ...(await this.recordAccessGroupMetadataMapsService.find(workspaceId)),
      objectMetadataId,
    });
  }

  async isObjectReferencedByRlsRuleRelation({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);

    return isNonEmptyArray(
      findRlsRuleRelationPredicatesToObject({
        ...metadataMaps,
        objectMetadataId,
      }),
    );
  }

  async findRelatedRecords({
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
