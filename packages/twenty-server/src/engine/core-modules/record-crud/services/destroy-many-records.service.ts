import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';

import { CommonDestroyManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-destroy-many-query-runner.service';
import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type DestroyManyRecordsParams } from 'src/engine/core-modules/record-crud/types/destroy-many-records-params.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

@Injectable()
export class DestroyManyRecordsService {
  private readonly logger = new Logger(DestroyManyRecordsService.name);

  constructor(
    private readonly commonDestroyManyRunner: CommonDestroyManyQueryRunnerService,
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
  ) {}

  async execute(params: DestroyManyRecordsParams): Promise<ToolOutput> {
    const { objectName, filter, authContext } = params;

    if (!isDefined(filter) || isRecordFilterEmpty(filter)) {
      return {
        success: false,
        message: `Failed to permanently delete records of ${objectName}`,
        error:
          'Filter must not be empty — permanently deleting without a filter is not allowed',
      };
    }

    try {
      const { queryRunnerContext, selectedFields, flatObjectMetadata } =
        await this.commonApiContextBuilder.build({
          authContext,
          objectName,
        });

      if (
        !canObjectBeManagedByAutomation({
          nameSingular: flatObjectMetadata.nameSingular,
        })
      ) {
        throw new RecordCrudException(
          'Failed to permanently delete: Object cannot be deleted by workflow',
          RecordCrudExceptionCode.INVALID_REQUEST,
        );
      }

      const { results: destroyedRecords } =
        await this.commonDestroyManyRunner.execute(
          { filter, selectedFields },
          queryRunnerContext,
        );

      this.logger.log(
        `Permanently deleted ${destroyedRecords.length} records of ${objectName}`,
      );

      return {
        success: true,
        message: `Permanently deleted ${destroyedRecords.length} records of ${objectName}`,
        result: destroyedRecords.map((record) => ({ id: record.id })),
      };
    } catch (error) {
      if (error instanceof RecordCrudException) {
        return {
          success: false,
          message: `Failed to permanently delete records of ${objectName}`,
          error: error.message,
        };
      }

      this.logger.error(
        `Failed to permanently delete records of ${objectName} in workspace ${authContext.workspace.id}: ${error}`,
      );

      return {
        success: false,
        message: `Failed to permanently delete records of ${objectName}`,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to permanently delete records',
      };
    }
  }
}
