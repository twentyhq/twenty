import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import {
  getFieldMetadataFormulaEvaluation,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { StoredFormulaFieldStaleRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-stale-record.service';
import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { STORED_FORMULA_FIELD_RECOMPUTE_BATCH_SIZE } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-batch-size.constant';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { quoteColumn } from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { COMPUTED_COLUMN_RECORD_ALIAS } from 'src/engine/twenty-orm/table-shape/constants/computed-column-record-alias.constant';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const RECORD_ID_COLUMN = quoteColumn(COMPUTED_COLUMN_RECORD_ALIAS, 'id');

type RecomputeRecordsParameters = {
  flatObjectMetadata: Pick<FlatObjectMetadata, 'nameSingular'>;
  recordIds: string[];
  shouldSkipEventEmission: boolean;
  formulaFieldMetadataIds?: string[];
};

@Injectable()
export class StoredFormulaFieldComputationService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly storedFormulaFieldDirtyRecordService: StoredFormulaFieldDirtyRecordService,
    private readonly storedFormulaFieldStaleRecordService: StoredFormulaFieldStaleRecordService,
  ) {}

  async recomputeStoredFormulaFieldsOfRecords({
    workspaceId,
    objectMetadataId,
    recordIds,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
  }): Promise<void> {
    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const flatObjectMetadata = this.findFlatObjectMetadata(objectMetadataId);

      if (!isDefined(flatObjectMetadata)) {
        return;
      }

      await this.recomputeRecordsInBatches({
        flatObjectMetadata,
        recordIds,
        shouldSkipEventEmission: false,
      });
    }, buildSystemAuthContext(workspaceId));
  }

  // Returns the id to resume after, or null once every record of the object is computed
  async recomputeStoredFormulaFieldsOfNextRecords({
    workspaceId,
    objectMetadataId,
    formulaFieldMetadataIds,
    afterRecordId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    formulaFieldMetadataIds: string[];
    afterRecordId: string | null;
  }): Promise<string | null> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const flatObjectMetadata = this.findFlatObjectMetadata(objectMetadataId);

      if (!isDefined(flatObjectMetadata)) {
        return null;
      }

      const storedFormulaFieldNames = this.findStoredFormulaFieldNames({
        flatObjectMetadata,
        formulaFieldMetadataIds,
      });

      // The formula may be gone, or computed on read, by the time the backfill runs
      if (!isNonEmptyArray(storedFormulaFieldNames)) {
        return null;
      }

      const recordIdsQueryBuilder = this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks(flatObjectMetadata.nameSingular)
        .createQueryBuilder(COMPUTED_COLUMN_RECORD_ALIAS)
        .withStoredColumnsOnly()
        .select(`${RECORD_ID_COLUMN}`, 'id')
        .orderBy(`${RECORD_ID_COLUMN}`, 'ASC')
        .limit(STORED_FORMULA_FIELD_RECORDS_PER_RUN);

      if (isDefined(afterRecordId)) {
        recordIdsQueryBuilder.where(`${RECORD_ID_COLUMN} > :afterRecordId`, {
          afterRecordId,
        });
      }

      const recordIds = (
        await recordIdsQueryBuilder.getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      const writtenRecordIds = await this.recomputeRecordsInBatches({
        flatObjectMetadata,
        recordIds,
        formulaFieldMetadataIds,
        // A full pass would otherwise fire an update event, webhook and workflow per record
        shouldSkipEventEmission: true,
      });

      // A concurrent write may have been overwritten with a value computed before it: re-checking writes only then
      await this.storedFormulaFieldDirtyRecordService.markRecordsDirty({
        workspaceId,
        objectMetadataId,
        recordIds: writtenRecordIds,
      });

      // Every record of the page, so a retry that finds its values already written still marks their readers
      await this.markRecordsReadingFormulasDirty({
        workspaceId,
        flatObjectMetadata,
        storedFormulaFieldNames,
        recordIds,
      });

      const hasMoreRecords =
        recordIds.length === STORED_FORMULA_FIELD_RECORDS_PER_RUN;

      if (!hasMoreRecords) {
        return null;
      }

      return recordIds[recordIds.length - 1];
    }, buildSystemAuthContext(workspaceId));
  }

  // A backfill writes without events, so the formulas of other records reading these ones would never hear of it
  private async markRecordsReadingFormulasDirty({
    workspaceId,
    flatObjectMetadata,
    storedFormulaFieldNames,
    recordIds,
  }: {
    workspaceId: string;
    flatObjectMetadata: Pick<FlatObjectMetadata, 'id' | 'nameSingular'>;
    storedFormulaFieldNames: string[];
    recordIds: string[];
  }): Promise<void> {
    const recordRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
        flatObjectMetadata.nameSingular,
      );

    for (const recordIdsBatch of chunk(
      recordIds,
      STORED_FORMULA_FIELD_RECOMPUTE_BATCH_SIZE,
    )) {
      const records = await recordRepository
        .createQueryBuilder(COMPUTED_COLUMN_RECORD_ALIAS)
        .withStoredColumnsOnly()
        .where(`${RECORD_ID_COLUMN} IN (:...recordIds)`, {
          recordIds: recordIdsBatch,
        })
        .getMany<Record<string, unknown> & { id: string }>();

      await this.storedFormulaFieldStaleRecordService.markStaleRecordsDirty({
        workspaceId,
        objectMetadataId: flatObjectMetadata.id,
        recordChanges: records.map((record) => ({
          recordId: record.id,
          properties: { after: record, updatedFields: storedFormulaFieldNames },
        })),
        isRecordUpdate: true,
        staleRecordKinds: ['related', 'lookingUp'],
      });
    }
  }

  private findStoredFormulaFieldNames({
    flatObjectMetadata,
    formulaFieldMetadataIds,
  }: {
    flatObjectMetadata: FlatObjectMetadata;
    formulaFieldMetadataIds: string[];
  }): string[] {
    return getFlatFieldsFromFlatObjectMetadata(
      flatObjectMetadata,
      getWorkspaceContext().flatFieldMetadataMaps,
    )
      .filter(
        (flatFieldMetadata) =>
          formulaFieldMetadataIds.includes(flatFieldMetadata.id) &&
          ['STORED', 'WRITE_TIME'].includes(
            getFieldMetadataFormulaEvaluation(flatFieldMetadata) ?? '',
          ),
      )
      .map(({ name }) => name);
  }

  private findFlatObjectMetadata(
    objectMetadataId: string,
  ): FlatObjectMetadata | undefined {
    return findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: getWorkspaceContext().flatObjectMetadataMaps,
    });
  }

  private async recomputeRecordsInBatches({
    flatObjectMetadata,
    recordIds,
    shouldSkipEventEmission,
    formulaFieldMetadataIds,
  }: RecomputeRecordsParameters): Promise<string[]> {
    const recordRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
        flatObjectMetadata.nameSingular,
        { shouldSkipEventEmission },
      );
    const writtenRecordIds: string[] = [];

    for (const recordIdsBatch of chunk(
      recordIds,
      STORED_FORMULA_FIELD_RECOMPUTE_BATCH_SIZE,
    )) {
      writtenRecordIds.push(
        ...(await recordRepository.recomputeStoredComputedColumns({
          recordIds: recordIdsBatch,
          fieldMetadataIds: formulaFieldMetadataIds,
        })),
      );
    }

    return writtenRecordIds;
  }
}
