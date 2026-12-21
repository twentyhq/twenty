import { Injectable, Logger } from '@nestjs/common';

import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CommonCreateManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/common-create-many-query-runner.service';
import { type ExistingRecordPreservedOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/existing-record-preserved-on-upsert.type';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type UpsertManyRecordsParams } from 'src/engine/core-modules/record-crud/types/upsert-many-records-params.type';
import { UpsertManyRecordsSplitService } from 'src/engine/core-modules/record-crud/services/upsert-many-records-split.service';
import { buildUpsertSplitMessages } from 'src/engine/core-modules/record-crud/utils/build-upsert-split-messages.util';
import { isFreshlyCreatedRecord } from 'src/engine/core-modules/record-crud/utils/is-freshly-created-record.util';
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
    private readonly upsertManyRecordsSplitService: UpsertManyRecordsSplitService,
  ) {}

  async execute(params: UpsertManyRecordsParams): Promise<ToolOutput> {
    const { objectName, objectRecords, authContext } = params;

    try {
      const {
        queryRunnerContext,
        selectedFields,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        unreadableFieldMetadataIds,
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

      const shouldPreserveExistingRecords =
        params.shouldPreserveExistingRecords === true;
      const shouldMatchByName = params.shouldMatchByName === true;
      const { flatIndexMaps } = queryRunnerContext;

      const split =
        (shouldPreserveExistingRecords || shouldMatchByName) &&
        isDefined(flatIndexMaps)
          ? await this.upsertManyRecordsSplitService.split({
              records: cleanedRecords,
              shouldPreserveExistingRecords,
              shouldMatchByName,
              context: {
                authContext,
                flatObjectMetadata,
                flatObjectMetadataMaps,
                flatFieldMetadataMaps,
                flatIndexMaps,
                unreadableFieldMetadataIds,
              },
            })
          : undefined;

      const recordsToWrite = split?.recordsToWrite ?? cleanedRecords;

      const { results: upsertedRecords } =
        recordsToWrite.length > 0
          ? await this.commonCreateManyRunner.execute(
              {
                data: recordsToWrite,
                selectedFields,
                upsert: true,
              },
              queryRunnerContext,
            )
          : { results: [] };

      const createdCount = upsertedRecords.filter(
        isFreshlyCreatedRecord,
      ).length;
      const updatedCount = upsertedRecords.length - createdCount;

      const message = [
        `Upserted ${upsertedRecords.length} records in ${objectName} (created: ${createdCount}, updated: ${updatedCount})`,
        ...buildUpsertSplitMessages(split),
      ].join('. ');

      this.logger.log(upsertedRecordsMessage);

      const toSlimRecord = (record: Partial<ObjectRecord>) => ({
        id: record.id,
        displayName: getRecordDisplayName(
          record,
          flatObjectMetadata,
          flatFieldMetadataMaps,
        ),
      });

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
            ? upsertedRecords.map(toSlimRecord)
            : upsertedRecords,
          created: createdCount,
          updated: updatedCount,
          total: upsertedRecords.length,
          ...(shouldPreserveExistingRecords &&
            isDefined(split) && {
              unchanged: split.unchangedExistingRecords.length,
              skippedExisting: split.skippedExistingRecords.length,
              skippedExistingRecords:
                split.skippedExistingRecords.map(toSlimRecord),
            }),
          ...(shouldMatchByName &&
            isDefined(split) && {
              ambiguousNames: split.ambiguousLabels,
              repeatedRows: split.repeatedLabels.length,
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
