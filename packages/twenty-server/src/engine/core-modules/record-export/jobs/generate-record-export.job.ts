import { Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { Readable } from 'stream';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import { type ObjectRecord } from 'twenty-shared/types';
import {
  formatRecordExportHeader,
  formatRecordExportRow,
  isDefined,
  isPlainObject,
} from 'twenty-shared/utils';

import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { type MessageQueueJobProgressContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import {
  RECORD_EXPORT_MAX_DURATION_MS,
  RECORD_EXPORT_MAX_FILE_BYTES,
  RECORD_EXPORT_REQUESTER_REFRESH_INTERVAL_MS,
} from 'src/engine/core-modules/record-export/constants/record-export.constants';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import { RecordExportQueryService } from 'src/engine/core-modules/record-export/services/record-export-query.service';
import { RecordExportWorkspaceService } from 'src/engine/core-modules/record-export/services/record-export.workspace-service';
import { type RecordExportQueryContext } from 'src/engine/core-modules/record-export/types/record-export-query-context.type';
import {
  type RecordExport,
  type RecordExportProgress,
} from 'src/engine/core-modules/record-export/types/record-export.type';
import { type CommonRelationsAggregatedValues } from 'src/engine/api/common/types/common-aggregated-values.type';
import { toRecordExportRow } from 'src/engine/core-modules/record-export/utils/to-record-export-row.util';
import { graphQLFormatResultFromSelectedFields } from 'src/engine/api/graphql/direct-execution/utils/graphql-format-result-from-selected-fields.util';
import { getRecordExportLocale } from 'src/engine/core-modules/record-export/utils/get-record-export-locale.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

type RecordExportFileProgress = RecordExportProgress & { size: number };

@Processor(MessageQueue.recordExportQueue)
export class GenerateRecordExportJob {
  private readonly logger = new Logger(GenerateRecordExportJob.name);

  constructor(
    private readonly recordExportWorkspaceService: RecordExportWorkspaceService,
    private readonly recordExportQueryService: RecordExportQueryService,
    private readonly fileStorageService: FileStorageService,
    @InjectWorkspaceScopedRepository(FileEntity)
    private readonly fileRepository: WorkspaceScopedRepository<FileEntity>,
    private readonly i18nService: I18nService,
  ) {}

  @Process(GenerateRecordExportJob.name)
  async handle(
    recordExport: RecordExport,
    { updateProgress, abortSignal }: MessageQueueJobProgressContext,
  ): Promise<void> {
    const progress: RecordExportFileProgress = {
      processedRecordCount: 0,
      totalRecordCount: null,
      size: 0,
    };
    let locale: keyof typeof APP_LOCALES = SOURCE_LOCALE;

    try {
      await this.recordExportWorkspaceService.assertPermissionsUnchanged(
        recordExport,
      );
      const signal = this.createAbortSignal(recordExport, abortSignal);
      await this.recordExportWorkspaceService.assertConnected(
        recordExport,
        signal,
      );
      const requester =
        await this.recordExportWorkspaceService.resolveRequester(recordExport);
      locale = getRecordExportLocale(requester);
      const context = await this.recordExportQueryService.buildContext({
        parameters: recordExport.parameters,
        authContext: requester,
      });
      progress.totalRecordCount =
        await this.recordExportQueryService.countRecords({ context });
      await this.writeFile(
        recordExport,
        this.generateCsv({
          recordExport,
          context,
          progress,
          signal,
          updateProgress,
        }),
        progress,
        signal,
      );
      await this.recordExportWorkspaceService.assertPermissionsUnchanged(
        recordExport,
      );
      await this.recordExportWorkspaceService.assertConnected(
        recordExport,
        signal,
      );
      await updateProgress({
        processedRecordCount: progress.processedRecordCount,
        totalRecordCount: progress.totalRecordCount,
      });
    } catch (error) {
      await this.fileStorageService
        .deleteFile(
          this.recordExportWorkspaceService.getFileResource(recordExport),
        )
        .catch(() =>
          this.logger.warn(
            `Failed to remove partial export ${recordExport.id}`,
          ),
        );
      await updateProgress({
        processedRecordCount: progress.processedRecordCount,
        totalRecordCount: progress.totalRecordCount,
        errorMessage: this.i18nService
          .getI18nInstance(locale)
          ._(
            error instanceof RecordExportException
              ? error.userFriendlyMessage
              : msg`The export failed. Please try again or export fewer records.`,
          ),
      }).catch(() => {});
      throw error;
    }
  }

  private toRows({
    context,
    records,
    relationAggregatedValues,
  }: {
    context: RecordExportQueryContext;
    records: ObjectRecord[];
    relationAggregatedValues?: CommonRelationsAggregatedValues;
  }): Record<string, unknown>[] {
    const { rowFormat, queryRunnerContext } = context;

    if (!isDefined(rowFormat)) {
      return records;
    }

    const nodes = graphQLFormatResultFromSelectedFields({
      result: { kind: 'records', records, relationAggregatedValues },
      fieldSelections: rowFormat.fieldSelections,
      flatObjectMetadata: queryRunnerContext.flatObjectMetadata,
      flatObjectMetadataMaps: queryRunnerContext.flatObjectMetadataMaps,
      flatFieldMetadataMaps: queryRunnerContext.flatFieldMetadataMaps,
    });

    return (Array.isArray(nodes) ? nodes : [])
      .filter(isPlainObject)
      .map((node) =>
        toRecordExportRow({
          node,
          connectionResponseKeys: rowFormat.connectionResponseKeys,
        }),
      );
  }

  private createAbortSignal(
    recordExport: RecordExport,
    abortSignal?: AbortSignal,
  ): AbortSignal {
    const remainingTime =
      RECORD_EXPORT_MAX_DURATION_MS - (Date.now() - recordExport.createdAt);
    if (remainingTime <= 0) {
      throw new RecordExportException(
        'Export duration limit exceeded',
        'DURATION_LIMIT_EXCEEDED',
        {
          userFriendlyMessage: msg`The export took too long. Please try exporting fewer records.`,
        },
      );
    }
    return AbortSignal.any([
      AbortSignal.timeout(remainingTime),
      ...(isDefined(abortSignal) ? [abortSignal] : []),
    ]);
  }

  private async writeFile(
    recordExport: RecordExport,
    csv: AsyncIterable<string>,
    progress: RecordExportFileProgress,
    signal: AbortSignal,
  ): Promise<void> {
    const resource =
      this.recordExportWorkspaceService.getFileResource(recordExport);
    const file = await this.fileStorageService.createPendingFile({
      ...resource,
      fileId: recordExport.id,
      size: 0,
      mimeType: 'application/octet-stream',
      settings: { isTemporaryFile: true, toDelete: false },
    });
    const stream = Readable.from(csv, { signal });
    try {
      await this.fileStorageService.writeFileStream({
        ...resource,
        stream,
        mimeType: 'text/csv',
      });
      await this.fileRepository.update(
        recordExport.workspaceId,
        { id: file.id },
        {
          status: FILE_STATUS.UPLOADED,
          size: progress.size,
          mimeType: 'text/csv',
        },
      );
    } finally {
      stream.destroy();
    }
  }

  private async *generateCsv({
    recordExport,
    context,
    progress,
    signal,
    updateProgress,
  }: {
    recordExport: RecordExport;
    context: RecordExportQueryContext;
    progress: RecordExportFileProgress;
    signal: AbortSignal;
    updateProgress: MessageQueueJobProgressContext['updateProgress'];
  }): AsyncGenerator<string> {
    const header = formatRecordExportHeader(context.columns);
    progress.size += Buffer.byteLength(header);
    yield header;
    let after: string | undefined;
    let lastRequesterRefreshAt = Date.now();

    do {
      await this.recordExportWorkspaceService.assertConnected(
        recordExport,
        signal,
      );
      await updateProgress({
        processedRecordCount: progress.processedRecordCount,
        totalRecordCount: progress.totalRecordCount,
      });
      await this.recordExportWorkspaceService.assertPermissionsUnchanged(
        recordExport,
      );
      if (
        Date.now() - lastRequesterRefreshAt >=
        RECORD_EXPORT_REQUESTER_REFRESH_INTERVAL_MS
      ) {
        context.queryRunnerContext.authContext =
          await this.recordExportWorkspaceService.resolveRequester(
            recordExport,
          );
        lastRequesterRefreshAt = Date.now();
      } else {
        await this.recordExportWorkspaceService.assertCanExport(
          context.queryRunnerContext.authContext,
        );
      }
      const { results, relationAggregatedValues } =
        await this.recordExportQueryService.readPage({
          context,
          after,
        });
      await this.recordExportWorkspaceService.assertPermissionsUnchanged(
        recordExport,
      );
      await this.recordExportWorkspaceService.assertConnected(
        recordExport,
        signal,
      );
      for (const record of this.toRows({
        context,
        records: results.records,
        relationAggregatedValues,
      })) {
        const row = formatRecordExportRow({
          columns: context.columns,
          record,
        });
        progress.size += Buffer.byteLength(row);
        if (progress.size > RECORD_EXPORT_MAX_FILE_BYTES) {
          throw new RecordExportException(
            'Export file size limit exceeded',
            'FILE_SIZE_LIMIT_EXCEEDED',
            {
              userFriendlyMessage: msg`The export file is too large. Please export fewer records.`,
            },
          );
        }
        yield row;
        progress.processedRecordCount++;
      }
      if (!results.pageInfo.hasNextPage) {
        break;
      }
      const endCursor = results.pageInfo.endCursor;
      if (!isDefined(endCursor) || endCursor === after) {
        throw new RecordExportException(
          'Export pagination did not advance',
          'PAGINATION_FAILED',
        );
      }
      after = endCursor;
    } while (true);
  }
}
