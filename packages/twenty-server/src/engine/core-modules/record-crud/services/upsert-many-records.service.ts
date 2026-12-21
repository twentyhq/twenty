import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type LabelMatchOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/label-match-on-upsert.type';
import { type ExistingRecordPreservedOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/existing-record-preserved-on-upsert.type';
import { CommonCreateManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/common-create-many-query-runner.service';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type UpsertManyRecordsParams } from 'src/engine/core-modules/record-crud/types/upsert-many-records-params.type';
import { isFreshlyCreatedRecord } from 'src/engine/core-modules/record-crud/utils/is-freshly-created-record.util';
import { buildLabelMatchOnUpsert } from 'src/engine/core-modules/record-crud/utils/build-label-match-on-upsert.util';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { removeUndefinedFromRecord } from 'src/engine/core-modules/record-crud/utils/remove-undefined-from-record.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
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

      const existingRecordsPreservedOnUpsert:
        | ExistingRecordPreservedOnUpsert[]
        | undefined = params.shouldPreserveExistingRecords ? [] : undefined;

      const { flatSearchFieldMetadataMaps } =
        await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId: authContext.workspace.id,
            flatMapsKeys: ['flatSearchFieldMetadataMaps'],
          },
        );

      const labelMatchOnUpsert: LabelMatchOnUpsert | undefined =
        buildLabelMatchOnUpsert({
          flatObjectMetadata,
          flatFieldMetadataMaps,
          flatSearchFieldMetadataMaps,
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
            existingRecordsPreservedOnUpsert,
            labelMatchOnUpsert,
          },
        );

      const createdCount = upsertedRecords.filter(
        isFreshlyCreatedRecord,
      ).length;
      const updatedCount = upsertedRecords.length - createdCount;

      const skippedExistingRecords = (existingRecordsPreservedOnUpsert ?? [])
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
        (existingRecordsPreservedOnUpsert?.length ?? 0) -
        skippedExistingRecords.length;

      const ambiguousLabels = labelMatchOnUpsert?.ambiguousLabels ?? [];
      const repeatedLabels = labelMatchOnUpsert?.repeatedLabels ?? [];

      const message = [
        `Upserted ${upsertedRecords.length} records in ${objectName} (created: ${createdCount}, updated: ${updatedCount})`,
        ...(unchangedCount > 0
          ? [`${unchangedCount} rows already matched existing records exactly`]
          : []),
        ...(skippedExistingRecords.length > 0
          ? [
              `${skippedExistingRecords.length} rows were NOT written because they would change values of existing records; ask the user before sending them again with updateExisting: true`,
            ]
          : []),
        ...(ambiguousLabels.length > 0
          ? [
              `${ambiguousLabels.length} rows were NOT written because several existing records share their name (${ambiguousLabels.join(', ')}); ask the user which one is meant`,
            ]
          : []),
        ...(repeatedLabels.length > 0
          ? [
              `${repeatedLabels.length} rows repeated the name of an earlier row and were not written again`,
            ]
          : []),
      ].join('. ');

      this.logger.log(message);

      return {
        success: true,
        message,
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
          ...(isDefined(existingRecordsPreservedOnUpsert) && {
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
