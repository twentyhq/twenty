import { Injectable, Logger } from '@nestjs/common';

import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { isObjectSyncedFromConnectedAccounts } from 'twenty-shared/workflow';

import { CommonUpdateOneQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-update-one-query-runner.service';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type UpdateRecordParams } from 'src/engine/core-modules/record-crud/types/update-record-params.type';
import { canFieldsBeUpdatedByAutomation } from 'src/engine/core-modules/record-crud/utils/can-fields-be-updated-by-automation.util';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import { isRecordUpdateInterrupted } from 'src/engine/core-modules/record-crud/utils/is-record-update-interrupted.util';
import { removeUndefinedFromRecord } from 'src/engine/core-modules/record-crud/utils/remove-undefined-from-record.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

@Injectable()
export class UpdateRecordService {
  private readonly logger = new Logger(UpdateRecordService.name);

  constructor(
    private readonly commonUpdateOneRunner: CommonUpdateOneQueryRunnerService,
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
  ) {}

  async execute(params: UpdateRecordParams): Promise<ToolOutput> {
    const {
      objectName,
      objectRecordId,
      objectRecord,
      fieldsToUpdate,
      authContext,
    } = params;

    if (!isDefined(objectRecordId) || !isValidUuid(objectRecordId)) {
      return {
        success: false,
        message: 'Failed to update: Object record ID must be a valid UUID',
        error: 'Invalid object record ID',
      };
    }

    let phase: 'preparing' | 'dispatched' | 'applied' = 'preparing';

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

      const fieldsToUpdateArray = fieldsToUpdate ?? Object.keys(objectRecord);

      const filteredObjectRecord = Object.keys(objectRecord).reduce(
        (acc, key) => {
          if (fieldsToUpdateArray.includes(key)) {
            return { ...acc, [key]: objectRecord[key] };
          }

          return acc;
        },
        {},
      );

      if (
        !canFieldsBeUpdatedByAutomation({
          flatObjectMetadata,
          flatFieldMetadataMaps,
          fieldNames: Object.keys(filteredObjectRecord),
          workspaceCustomApplicationId:
            authContext.workspace.workspaceCustomApplicationId,
        })
      ) {
        throw new RecordCrudException(
          'Failed to update: Object cannot be updated by automation',
          RecordCrudExceptionCode.INVALID_REQUEST,
        );
      }

      if (fieldsToUpdateArray.length === 0) {
        return {
          success: true,
          message: 'Zero changes. No fields supplied for the update.',
          result: undefined,
        };
      }

      const cleanedRecord = removeUndefinedFromRecord(filteredObjectRecord);

      phase = 'dispatched';
      const { results: updatedRecord } =
        await this.commonUpdateOneRunner.execute(
          {
            id: objectRecordId,
            data: cleanedRecord,
            selectedFields,
          },
          queryRunnerContext,
        );

      phase = 'applied';
      this.logger.log(`Record updated successfully in ${objectName}`);

      if (
        isObjectSyncedFromConnectedAccounts({
          nameSingular: flatObjectMetadata.nameSingular,
        })
      ) {
        return {
          success: true,
          message: `Record updated successfully in ${objectName}`,
          result: { id: objectRecordId },
        };
      }

      return {
        success: true,
        message: `Record updated successfully in ${objectName}`,
        result: params.slimResponse
          ? {
              id: objectRecordId,
              displayName: getRecordDisplayName(
                updatedRecord,
                flatObjectMetadata,
                flatFieldMetadataMaps,
              ),
            }
          : updatedRecord,
      };
    } catch (error) {
      if (phase === 'applied' && params.slimResponse) {
        this.logger.error(`Failed to format updated record: ${error}`);

        return {
          success: true,
          message: `Record updated in ${objectName}. The display name is unavailable. Do not repeat the update.`,
          result: { id: objectRecordId },
        };
      }

      if (error instanceof RecordCrudException) {
        return {
          success: false,
          message: `Failed to update record in ${objectName}`,
          error: error.message,
        };
      }

      this.logger.error(`Failed to update record: ${error}`);

      if (
        params.slimResponse &&
        phase === 'dispatched' &&
        isRecordUpdateInterrupted(error)
      ) {
        return {
          success: false,
          message: `Update outcome unknown. Read the requested fields on ${objectName} ${objectRecordId} to check their current values. Do not resend the update.`,
          error: 'The update was interrupted and may have taken effect.',
        };
      }

      return {
        success: false,
        message:
          phase === 'preparing'
            ? `Update did not run in ${objectName}.`
            : `Failed to update record in ${objectName}`,
        error:
          error instanceof Error ? error.message : 'Failed to update record',
      };
    }
  }
}
