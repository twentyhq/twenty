import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { type StoredFormulaSourceRecordChange } from 'src/engine/core-modules/stored-formula-field/types/stored-formula-source-record-change.type';
import { type StoredFormulaWatchPlans } from 'src/engine/core-modules/stored-formula-field/types/stored-formula-watch-plans.type';
import { getStoredFormulaWatchPlans } from 'src/engine/core-modules/stored-formula-field/utils/build-stored-formula-watch-plans.util';
import { findStaleStoredFormulaRecordIdsByObjectMetadataId } from 'src/engine/core-modules/stored-formula-field/utils/find-stale-stored-formula-record-ids-by-object-metadata-id.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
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
        this.markRecordsDirtyByJoinColumnValues({
          workspaceId,
          objectMetadataId: watchPlan.objectMetadataId,
          joinColumnName: watchPlan.joinColumnName,
          joinColumnValues: this.findRecordIdsChangingFields({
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

  // Pages through the records pointing to the given ones, so a widely looked-up record never loads them all
  private async markRecordsDirtyByJoinColumnValues({
    workspaceId,
    objectMetadataId,
    joinColumnName,
    joinColumnValues,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    joinColumnName: string;
    joinColumnValues: string[];
  }): Promise<void> {
    if (!isNonEmptyArray(joinColumnValues)) {
      return;
    }

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: objectMetadataId,
        flatEntityMaps: getWorkspaceContext().flatObjectMetadataMaps,
      });

      if (!isDefined(flatObjectMetadata)) {
        return;
      }

      const recordRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
          flatObjectMetadata.nameSingular,
        );
      let afterRecordId: string | undefined;

      while (true) {
        const recordIdsQueryBuilder = recordRepository
          .createQueryBuilder(COMPUTED_COLUMN_RECORD_ALIAS)
          .withStoredColumnsOnly()
          .select(RECORD_ID_COLUMN, 'id')
          .where(
            `${quoteColumn(COMPUTED_COLUMN_RECORD_ALIAS, joinColumnName)} IN (:...joinColumnValues)`,
            { joinColumnValues },
          )
          .orderBy(RECORD_ID_COLUMN, 'ASC')
          .limit(STORED_FORMULA_FIELD_RECORDS_PER_RUN);

        if (isDefined(afterRecordId)) {
          recordIdsQueryBuilder.andWhere(
            `${RECORD_ID_COLUMN} > :afterRecordId`,
            {
              afterRecordId,
            },
          );
        }

        const recordIds = (
          await recordIdsQueryBuilder.getRawMany<{ id: string }>()
        ).map(({ id }) => id);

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
    }, buildSystemAuthContext(workspaceId));
  }
}
