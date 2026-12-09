import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { canObjectBeManagedByAutomation } from 'twenty-shared/workflow';

import { CommonRestoreManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-restore-many-query-runner.service';
import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
import {
  RecordCrudException,
  RecordCrudExceptionCode,
} from 'src/engine/core-modules/record-crud/exceptions/record-crud.exception';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type RestoreManyRecordsParams } from 'src/engine/core-modules/record-crud/types/restore-many-records-params.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

@Injectable()
export class RestoreManyRecordsService {
  private readonly logger = new Logger(RestoreManyRecordsService.name);

  constructor(
    private readonly commonRestoreManyRunner: CommonRestoreManyQueryRunnerService,
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
  ) {}

  async execute(params: RestoreManyRecordsParams): Promise<ToolOutput> {
    const { objectName, filter, authContext } = params;

    if (!isDefined(filter) || isRecordFilterEmpty(filter)) {
      return {
        success: false,
        message: `Failed to restore records of ${objectName}`,
        error:
          'Filter must not be empty — restoring without a filter is not allowed',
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
          'Failed to restore: Object cannot be restored by workflow',
          RecordCrudExceptionCode.INVALID_REQUEST,
        );
      }

      const { results: restoredRecords } =
        await this.commonRestoreManyRunner.execute(
          {
            filter: { and: [filter, { deletedAt: { is: 'NOT_NULL' } }] },
            selectedFields,
          },
          queryRunnerContext,
        );

      this.logger.log(
        `Restored ${restoredRecords.length} records of ${objectName}`,
      );

      return {
        success: true,
        message: `Restored ${restoredRecords.length} records of ${objectName}`,
        result: restoredRecords.map((record) => ({ id: record.id })),
      };
    } catch (error) {
      if (error instanceof RecordCrudException) {
        return {
          success: false,
          message: `Failed to restore records of ${objectName}`,
          error: error.message,
        };
      }

      this.logger.error(
        `Failed to restore records of ${objectName} in workspace ${authContext.workspace.id}: ${error}`,
      );

      return {
        success: false,
        message: `Failed to restore records of ${objectName}`,
        error:
          error instanceof Error ? error.message : 'Failed to restore records',
      };
    }
  }
}
