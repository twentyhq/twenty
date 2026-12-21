import { Injectable, Logger } from '@nestjs/common';

import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CommonCreateManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/common-create-many-query-runner.service';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type UpsertManyRecordsParams } from 'src/engine/core-modules/record-crud/types/upsert-many-records-params.type';
import { UpsertManyRecordsSplitService } from 'src/engine/core-modules/record-crud/services/upsert-many-records-split.service';
import { buildUpsertManyRecordsMessage } from 'src/engine/core-modules/record-crud/utils/build-upsert-many-records-message.util';
import { isFreshlyCreatedRecord } from 'src/engine/core-modules/record-crud/utils/is-freshly-created-record.util';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { removeUndefinedFromRecord } from 'src/engine/core-modules/record-crud/utils/remove-undefined-from-record.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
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
      const shouldUpdateRecordsMatchedByName =
        params.shouldUpdateRecordsMatchedByName === true;
      const shouldReportPreservedRecords =
        shouldPreserveExistingRecords ||
        (shouldMatchByName && !shouldUpdateRecordsMatchedByName);
      const { flatIndexMaps } = queryRunnerContext;

      const split =
        (shouldPreserveExistingRecords || shouldMatchByName) &&
        isDefined(flatIndexMaps)
          ? await this.upsertManyRecordsSplitService.split({
              records: cleanedRecords,
              shouldPreserveExistingRecords,
              shouldMatchByName,
              shouldUpdateRecordsMatchedByName,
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

      const upsertedRecordsMessage = `Upserted ${upsertedRecords.length} records in ${objectName} (created: ${createdCount}, updated: ${updatedCount})`;
      const unchangedCount = split?.unchangedExistingRecords.length ?? 0;
      const skippedExistingCount = split?.skippedExistingRecords.length ?? 0;
      const ambiguousLabels = split?.ambiguousLabels ?? [];
      const repeatedLabelsCount = split?.repeatedLabels.length ?? 0;

      this.logger.log(
        `${upsertedRecordsMessage} in workspace ${authContext.workspace.id} (unchanged: ${unchangedCount}, skipped: ${skippedExistingCount}, ambiguous: ${ambiguousLabels.length}, repeated: ${repeatedLabelsCount})`,
      );

      const message = buildUpsertManyRecordsMessage({
        upsertedRecordsMessage,
        unchangedCount,
        skippedExistingCount,
        ambiguousLabels,
        repeatedLabelsCount,
      });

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
        message,
        result: {
          records: params.slimResponse
            ? upsertedRecords.map(toSlimRecord)
            : upsertedRecords,
          created: createdCount,
          updated: updatedCount,
          total: upsertedRecords.length,
          ...(shouldReportPreservedRecords &&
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
