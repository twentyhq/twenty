import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { type StoredFormulaSourceRecordChange } from 'src/engine/core-modules/stored-formula-field/types/stored-formula-source-record-change.type';
import {
  type StoredFormulaRecordWatchPlan,
  type StoredFormulaWatchPlans,
} from 'src/engine/core-modules/stored-formula-field/types/stored-formula-watch-plans.type';
import { getStoredFormulaWatchPlans } from 'src/engine/core-modules/stored-formula-field/utils/build-stored-formula-watch-plans.util';
import { findStaleStoredFormulaRecordIdsByObjectMetadataId } from 'src/engine/core-modules/stored-formula-field/utils/find-stale-stored-formula-record-ids-by-object-metadata-id.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { quoteColumn } from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { COMPUTED_COLUMN_RECORD_ALIAS } from 'src/engine/twenty-orm/table-shape/constants/computed-column-record-alias.constant';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const RECORD_ID_COLUMN = quoteColumn(COMPUTED_COLUMN_RECORD_ALIAS, 'id');

// own: the changed records; related: the records aggregating them; lookingUp: the records pointing to them
export type StaleStoredFormulaRecordKind = 'own' | 'related' | 'lookingUp';

type MarkStaleRecordsDirtyParameters = {
  workspaceId: string;
  objectMetadataId: string;
  recordChanges: StoredFormulaSourceRecordChange[];
  isRecordUpdate: boolean;
};

type MarkKindDirtyParameters<
  TWatchPlanName extends keyof StoredFormulaWatchPlans,
> = MarkStaleRecordsDirtyParameters & {
  watchPlans: Pick<StoredFormulaWatchPlans, TWatchPlanName>;
};

@Injectable()
export class StoredFormulaFieldStaleRecordService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly storedFormulaFieldDirtyRecordService: StoredFormulaFieldDirtyRecordService,
  ) {}

  async markStaleRecordsDirty({
    staleRecordKinds,
    ...parameters
  }: MarkStaleRecordsDirtyParameters & {
    staleRecordKinds: StaleStoredFormulaRecordKind[];
  }): Promise<void> {
    if (!isNonEmptyArray(parameters.recordChanges)) {
      return;
    }

    const watchPlans = getStoredFormulaWatchPlans(
      await this.workspaceCacheService.getOrRecompute(parameters.workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]),
    );
    const markDirtyParameters = { ...parameters, watchPlans };

    await Promise.all([
      staleRecordKinds.includes('own')
        ? this.markOwnRecordsDirty(markDirtyParameters)
        : undefined,
      staleRecordKinds.includes('related')
        ? this.markRelatedRecordsDirty(markDirtyParameters)
        : undefined,
      staleRecordKinds.includes('lookingUp')
        ? this.markLookingUpRecordsDirty(markDirtyParameters)
        : undefined,
    ]);
  }

  async markBackfillReadersDirty({
    workspaceId,
    flatObjectMetadata,
    recordIds,
    computedFieldNames,
    isLastPage,
  }: {
    workspaceId: string;
    flatObjectMetadata: Pick<FlatObjectMetadata, 'id' | 'nameSingular'>;
    recordIds: string[];
    computedFieldNames: string[];
    isLastPage: boolean;
  }): Promise<void> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      getWorkspaceContext();
    const {
      lookedUpRecordWatchPlansByObjectMetadataId,
      relatedRecordWatchPlansByObjectMetadataId,
    } = getStoredFormulaWatchPlans({
      flatObjectMetadataMaps,
      flatFieldMetadataMapsOrm: flatFieldMetadataMaps,
    });
    const readsComputedField = ({
      watchedFieldNames,
    }: StoredFormulaRecordWatchPlan) =>
      computedFieldNames.some((name) => watchedFieldNames.has(name));

    const lookupPlans =
      lookedUpRecordWatchPlansByObjectMetadataId[flatObjectMetadata.id] ?? [];

    // A replayed page may already contain the new values even if its lookups were never queued.
    for (const { objectMetadataId, joinColumnName } of lookupPlans.filter(
      readsComputedField,
    )) {
      await this.storedFormulaFieldDirtyRecordService.markParentRecordsStale({
        workspaceId,
        objectMetadataId,
        joinColumnName,
        parentRecordIds: recordIds,
      });
    }

    // Aggregates can observe partial totals until every page has been written.
    if (!isLastPage) {
      return;
    }

    const aggregatePlans =
      relatedRecordWatchPlansByObjectMetadataId[flatObjectMetadata.id] ?? [];

    for (const { objectMetadataId, joinColumnName } of aggregatePlans.filter(
      readsComputedField,
    )) {
      const joinColumn = quoteColumn(
        COMPUTED_COLUMN_RECORD_ALIAS,
        joinColumnName,
      );
      const queryBuilder = this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks(flatObjectMetadata.nameSingular)
        .createQueryBuilder(COMPUTED_COLUMN_RECORD_ALIAS)
        .withStoredColumnsOnly()
        .where(`${joinColumn} IS NOT NULL`)
        .groupBy(joinColumn);

      await this.markRecordIdsFromQueryDirty({
        workspaceId,
        objectMetadataId,
        recordIdColumn: joinColumn,
        queryBuilder,
      });
    }
  }

  private async markOwnRecordsDirty({
    workspaceId,
    objectMetadataId,
    recordChanges,
    watchPlans: { watchedOwnFieldNamesByObjectMetadataId },
    isRecordUpdate,
  }: MarkKindDirtyParameters<'watchedOwnFieldNamesByObjectMetadataId'>): Promise<void> {
    const watchedOwnFieldNames =
      watchedOwnFieldNamesByObjectMetadataId[objectMetadataId];

    if (!isDefined(watchedOwnFieldNames)) {
      return;
    }

    await this.storedFormulaFieldDirtyRecordService.markRecordsDirty({
      workspaceId,
      objectMetadataId,
      recordIds: this.findRecordIdsChangingFields({
        recordChanges,
        watchedFieldNames: watchedOwnFieldNames,
        isRecordUpdate,
      }),
    });
  }

  private async markRelatedRecordsDirty({
    workspaceId,
    objectMetadataId,
    recordChanges,
    watchPlans: { relatedRecordWatchPlansByObjectMetadataId },
    isRecordUpdate,
  }: MarkKindDirtyParameters<'relatedRecordWatchPlansByObjectMetadataId'>): Promise<void> {
    const watchPlans =
      relatedRecordWatchPlansByObjectMetadataId[objectMetadataId];

    if (!isDefined(watchPlans)) {
      return;
    }

    const staleRecordIdsByObjectMetadataId =
      findStaleStoredFormulaRecordIdsByObjectMetadataId({
        recordChanges,
        watchPlans,
        isRecordUpdate,
      });

    await Promise.all(
      Object.entries(staleRecordIdsByObjectMetadataId).map(
        ([staleObjectMetadataId, recordIds]) =>
          this.storedFormulaFieldDirtyRecordService.markRecordsDirty({
            workspaceId,
            objectMetadataId: staleObjectMetadataId,
            recordIds,
          }),
      ),
    );
  }

  private async markLookingUpRecordsDirty({
    workspaceId,
    objectMetadataId,
    recordChanges,
    watchPlans: { lookedUpRecordWatchPlansByObjectMetadataId },
    isRecordUpdate,
  }: MarkKindDirtyParameters<'lookedUpRecordWatchPlansByObjectMetadataId'>): Promise<void> {
    const watchPlans =
      lookedUpRecordWatchPlansByObjectMetadataId[objectMetadataId] ?? [];

    await Promise.all(
      watchPlans.map((watchPlan) =>
        this.storedFormulaFieldDirtyRecordService.markParentRecordsStale({
          workspaceId,
          objectMetadataId: watchPlan.objectMetadataId,
          joinColumnName: watchPlan.joinColumnName,
          parentRecordIds: this.findRecordIdsChangingFields({
            recordChanges,
            watchedFieldNames: watchPlan.watchedFieldNames,
            isRecordUpdate,
          }),
        }),
      ),
    );
  }

  private findRecordIdsChangingFields({
    recordChanges,
    watchedFieldNames,
    isRecordUpdate,
  }: {
    recordChanges: StoredFormulaSourceRecordChange[];
    watchedFieldNames: ReadonlySet<string>;
    isRecordUpdate: boolean;
  }): string[] {
    return recordChanges
      .filter(
        ({ properties: { updatedFields } }) =>
          !isRecordUpdate ||
          (updatedFields ?? []).some((fieldName) =>
            watchedFieldNames.has(fieldName),
          ),
      )
      .map(({ recordId }) => recordId);
  }

  // One bounded page of the records pointing to the stale parents; true while some remain to resolve
  async resolveNextStaleParentRecords({
    workspaceId,
    objectMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
  }): Promise<boolean> {
    const { parentRecordIdsByJoinColumnName, afterRecordId } =
      await this.storedFormulaFieldDirtyRecordService.takeDrainingParentRecordKeys(
        {
          workspaceId,
          objectMetadataId,
          size: STORED_FORMULA_FIELD_RECORDS_PER_RUN,
        },
      );

    if (Object.keys(parentRecordIdsByJoinColumnName).length === 0) {
      return false;
    }

    const recordIds = await this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.findRecordIdsPointingToParents({
          objectMetadataId,
          parentRecordIdsByJoinColumnName,
          afterRecordId,
        }),
      buildSystemAuthContext(workspaceId),
    );

    await this.storedFormulaFieldDirtyRecordService.addDirtyRecordIds({
      workspaceId,
      objectMetadataId,
      recordIds,
    });

    return this.storedFormulaFieldDirtyRecordService.advanceDrainingParentRecords(
      {
        workspaceId,
        objectMetadataId,
        afterRecordId:
          recordIds.length === STORED_FORMULA_FIELD_RECORDS_PER_RUN
            ? recordIds[recordIds.length - 1]
            : null,
      },
    );
  }

  private async findRecordIdsPointingToParents({
    objectMetadataId,
    parentRecordIdsByJoinColumnName,
    afterRecordId,
  }: {
    objectMetadataId: string;
    parentRecordIdsByJoinColumnName: Record<string, string[]>;
    afterRecordId?: string;
  }): Promise<string[]> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      getWorkspaceContext();
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      return [];
    }

    // A parent marked through a relation no formula reads anymore has nothing left to refresh
    const watchedJoinColumnNames = new Set(
      Object.values(
        getStoredFormulaWatchPlans({
          flatObjectMetadataMaps,
          flatFieldMetadataMapsOrm: flatFieldMetadataMaps,
        }).lookedUpRecordWatchPlansByObjectMetadataId,
      )
        .flat()
        .filter(isDefined)
        .filter((watchPlan) => watchPlan.objectMetadataId === objectMetadataId)
        .map(({ joinColumnName }) => joinColumnName),
    );
    const joinColumnConditions: string[] = [];
    const parameters: Record<string, string[]> = {};

    for (const [joinColumnName, parentRecordIds] of Object.entries(
      parentRecordIdsByJoinColumnName,
    )) {
      if (!watchedJoinColumnNames.has(joinColumnName)) {
        continue;
      }

      const parameterName = `parentRecordIds${joinColumnConditions.length}`;

      joinColumnConditions.push(
        `${quoteColumn(COMPUTED_COLUMN_RECORD_ALIAS, joinColumnName)} IN (:...${parameterName})`,
      );
      parameters[parameterName] = parentRecordIds;
    }

    if (joinColumnConditions.length === 0) {
      return [];
    }

    const queryBuilder = this.workspaceOrmManager
      .getRepositoryWithoutPermissionChecks(flatObjectMetadata.nameSingular)
      .createQueryBuilder(COMPUTED_COLUMN_RECORD_ALIAS)
      .withStoredColumnsOnly()
      .select(RECORD_ID_COLUMN, 'id')
      .where(`(${joinColumnConditions.join(' OR ')})`, parameters)
      .orderBy(RECORD_ID_COLUMN, 'ASC')
      .limit(STORED_FORMULA_FIELD_RECORDS_PER_RUN);

    if (isDefined(afterRecordId)) {
      queryBuilder.andWhere(`${RECORD_ID_COLUMN} > :afterRecordId`, {
        afterRecordId,
      });
    }

    return (await queryBuilder.getRawMany<{ id: string }>()).map(
      ({ id }) => id,
    );
  }

  private async markRecordIdsFromQueryDirty({
    workspaceId,
    objectMetadataId,
    recordIdColumn,
    queryBuilder,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIdColumn: string;
    queryBuilder: WorkspaceSelectQueryBuilder;
  }): Promise<void> {
    let afterRecordId: string | undefined;

    while (true) {
      const page = queryBuilder
        .clone()
        .select(recordIdColumn, 'id')
        .orderBy(recordIdColumn, 'ASC')
        .limit(STORED_FORMULA_FIELD_RECORDS_PER_RUN);

      if (isDefined(afterRecordId)) {
        page.andWhere(`${recordIdColumn} > :afterRecordId`, { afterRecordId });
      }

      const recordIds = (await page.getRawMany<{ id: string }>()).map(
        ({ id }) => id,
      );

      await this.storedFormulaFieldDirtyRecordService.markRecordsDirty({
        workspaceId,
        objectMetadataId,
        recordIds,
      });

      if (recordIds.length < STORED_FORMULA_FIELD_RECORDS_PER_RUN) {
        return;
      }

      afterRecordId = recordIds[recordIds.length - 1];
    }
  }
}
