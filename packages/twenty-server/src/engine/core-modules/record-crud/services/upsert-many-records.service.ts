import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CommonCreateManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/common-create-many-query-runner.service';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type UpsertManyRecordsParams } from 'src/engine/core-modules/record-crud/types/upsert-many-records-params.type';
import { buildExistingRecordsPreservationOnUpsert } from 'src/engine/core-modules/record-crud/utils/build-existing-records-preservation-on-upsert.util';
import { buildLabelMatchOnUpsert } from 'src/engine/core-modules/record-crud/utils/build-label-match-on-upsert.util';
import { buildUpsertManyRecordsMessage } from 'src/engine/core-modules/record-crud/utils/build-upsert-many-records-message.util';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { isFreshlyCreatedRecord } from 'src/engine/core-modules/record-crud/utils/is-freshly-created-record.util';
import { removeUndefinedFromRecord } from 'src/engine/core-modules/record-crud/utils/remove-undefined-from-record.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';

@Injectable()
export class UpsertManyRecordsService {
  private readonly logger = new Logger(UpsertManyRecordsService.name);

  constructor(
    private readonly commonCreateManyRunner: CommonCreateManyQueryRunnerService,
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async execute(params: UpsertManyRecordsParams): Promise<ToolOutput> {
    const { objectName, objectRecords, authContext } = params;

    try {
      const {
        queryRunnerContext,
        selectedFields,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      } = await this.commonApiContextBuilder.build({
        authContext,
        objectName,
      });

      if (
        !canObjectBeManagedByAutomation({
          nameSingular: flatObjectMetadata.nameSingular,
        })
      ) {
        throw new RecordCrudException(
          'Failed to upsert: Object cannot be upserted by workflow',
          RecordCrudExceptionCode.INVALID_REQUEST,
        );
      }

      const cleanedRecords = objectRecords.map((record) => ({
        ...removeUndefinedFromRecord(record),
        ...(isDefined(params.createdBy) && { createdBy: params.createdBy }),
      }));

      const { flatSearchFieldMetadataMaps } =
        await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId: authContext.workspace.id,
            flatMapsKeys: ['flatSearchFieldMetadataMaps'],
          },
        );

      const labelMatchOnUpsert = buildLabelMatchOnUpsert({
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatSearchFieldMetadataMaps,
      });

      const existingRecordsPreservationOnUpsert =
        buildExistingRecordsPreservationOnUpsert({
          updateExisting: params.updateExisting,
          isMatchingByLabel: isDefined(labelMatchOnUpsert),
        });

      const { results: upsertedRecords } =
        await this.commonCreateManyRunner.execute(
          {
            data: cleanedRecords,
            selectedFields,
            upsert: true,
          },
          {
            ...queryRunnerContext,
            existingRecordsPreservationOnUpsert,
            labelMatchOnUpsert,
          },
        );

      const createdCount = upsertedRecords.filter(
        isFreshlyCreatedRecord,
      ).length;
      const updatedCount = upsertedRecords.length - createdCount;

      const preservedExistingRecords =
        existingRecordsPreservationOnUpsert?.preservedExistingRecords ?? [];
      const skippedExistingRecords = preservedExistingRecords
        .filter(({ wouldHaveChanged }) => wouldHaveChanged)
        .map(({ existingRecord }) => ({
          id: existingRecord.id,
          displayName: getRecordDisplayName(
            existingRecord,
            flatObjectMetadata,
            flatFieldMetadataMaps,
          ),
        }));
      const unchangedCount =
        preservedExistingRecords.length - skippedExistingRecords.length;

      const ambiguousLabels = labelMatchOnUpsert?.ambiguousLabels ?? [];
      const repeatedLabels = labelMatchOnUpsert?.repeatedLabels ?? [];

      const upsertedRecordsMessage = `Upserted ${upsertedRecords.length} records in ${objectName} (created: ${createdCount}, updated: ${updatedCount})`;

      this.logger.log(upsertedRecordsMessage);

      return {
        success: true,
        message: buildUpsertManyRecordsMessage({
          upsertedRecordsMessage,
          unchangedCount,
          skippedExistingCount: skippedExistingRecords.length,
          ambiguousLabels,
          repeatedLabelsCount: repeatedLabels.length,
        }),
        result: {
          records: params.slimResponse
            ? upsertedRecords.map((record) => ({
                id: record.id,
                displayName: getRecordDisplayName(
                  record,
                  flatObjectMetadata,
                  flatFieldMetadataMaps,
                ),
              }))
            : upsertedRecords,
          created: createdCount,
          updated: updatedCount,
          total: upsertedRecords.length,
          ...(isDefined(existingRecordsPreservationOnUpsert) && {
            unchanged: unchangedCount,
            skippedExisting: skippedExistingRecords.length,
            skippedExistingRecords,
          }),
          ...(isDefined(labelMatchOnUpsert) && {
            ambiguousNames: ambiguousLabels,
            repeatedRows: repeatedLabels.length,
          }),
        },
      };
    } catch (error) {
      if (error instanceof RecordCrudException) {
        return {
          success: false,
          message: `Failed to upsert records in ${objectName}`,
          error: error.message,
        };
      }

      this.logger.error(`Failed to upsert records: ${error}`);

      return {
        success: false,
        message: `Failed to upsert records in ${objectName}`,
        error:
          error instanceof Error ? error.message : 'Failed to upsert records',
      };
    }
  }
}
