import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { StoredFormulaFieldStaleRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-stale-record.service';
import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { selectStoredFormulaFieldsToBackfill } from 'src/engine/core-modules/stored-formula-field/utils/select-stored-formula-fields-to-backfill.util';
import { STORED_FORMULA_FIELD_RECOMPUTE_BATCH_SIZE } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-batch-size.constant';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type CompiledFormulaField } from 'src/engine/metadata-modules/formula-field/types/compiled-formula-field.type';
import { getCompiledObjectFormulaFields } from 'src/engine/metadata-modules/formula-field/utils/compile-object-formula-fields.util';
import { quoteColumn } from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { COMPUTED_COLUMN_RECORD_ALIAS } from 'src/engine/twenty-orm/table-shape/constants/computed-column-record-alias.constant';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const RECORD_ID_COLUMN = quoteColumn(COMPUTED_COLUMN_RECORD_ALIAS, 'id');

type RecomputeRecordsParameters = {
  flatObjectMetadata: Pick<FlatObjectMetadata, 'nameSingular'>;
  recordIds: string[];
  shouldSkipEventEmission: boolean;
  formulaFieldMetadataIds: string[];
  batchSize: number;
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

      const backgroundFormulaFieldMetadataIds = this.findCompiledFormulaFields({
        workspaceId,
        flatObjectMetadata,
      })
        .filter(({ evaluation }) => evaluation === 'STORED')
        .map(({ flatFieldMetadata }) => flatFieldMetadata.id);

      // A formula computed on write is current after every write; only background formulas go stale
      if (!isNonEmptyArray(backgroundFormulaFieldMetadataIds)) {
        return;
      }

      await this.recomputeRecordsInBatches({
        flatObjectMetadata,
        recordIds,
        formulaFieldMetadataIds: backgroundFormulaFieldMetadataIds,
        batchSize: STORED_FORMULA_FIELD_RECOMPUTE_BATCH_SIZE,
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

      const formulaFieldsToBackfill = this.findFormulaFieldsToBackfill({
        workspaceId,
        flatObjectMetadata,
        formulaFieldMetadataIds,
      });

      // The formula may be gone, or computed on read, by the time the backfill runs
      if (!isNonEmptyArray(formulaFieldsToBackfill)) {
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
        formulaFieldMetadataIds: formulaFieldsToBackfill.map(
          ({ flatFieldMetadata }) => flatFieldMetadata.id,
        ),
        // Batches only bound the events a live recompute sends at once, and a backfill sends none
        batchSize: recordIds.length,
        // A full pass would otherwise fire an update event, webhook and workflow per record
        shouldSkipEventEmission: true,
      });

      // A concurrent write may have been overwritten with a value computed before it: re-checking writes only then
      await this.storedFormulaFieldDirtyRecordService.markRecordsDirty({
        workspaceId,
        objectMetadataId,
        recordIds: writtenRecordIds,
      });

      const isLastPage =
        recordIds.length < STORED_FORMULA_FIELD_RECORDS_PER_RUN;

      await this.storedFormulaFieldStaleRecordService.markBackfillReadersDirty({
        workspaceId,
        flatObjectMetadata,
        recordIds,
        computedFieldNames: formulaFieldsToBackfill.map(
          ({ flatFieldMetadata }) => flatFieldMetadata.name,
        ),
        isLastPage,
      });

      if (isLastPage) {
        return null;
      }

      return recordIds[recordIds.length - 1];
    }, buildSystemAuthContext(workspaceId));
  }

  private findFormulaFieldsToBackfill({
    workspaceId,
    flatObjectMetadata,
    formulaFieldMetadataIds,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    formulaFieldMetadataIds: string[];
  }): CompiledFormulaField[] {
    return selectStoredFormulaFieldsToBackfill({
      formulaFields: this.findCompiledFormulaFields({
        workspaceId,
        flatObjectMetadata,
      }),
      formulaFieldMetadataIds,
    });
  }

  private findCompiledFormulaFields({
    workspaceId,
    flatObjectMetadata,
  }: {
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
  }): CompiledFormulaField[] {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      getWorkspaceContext();

    return getCompiledObjectFormulaFields({
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      schemaName: getWorkspaceSchemaName(workspaceId),
    }).formulaFields;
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
    batchSize,
  }: RecomputeRecordsParameters): Promise<string[]> {
    const recordRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
        flatObjectMetadata.nameSingular,
        { shouldSkipEventEmission },
      );
    const writtenRecordIds: string[] = [];

    for (const recordIdsBatch of chunk(recordIds, batchSize)) {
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
