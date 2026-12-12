import { msg } from '@lingui/core/macro';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import { formatRecordExportHeader, isDefined } from 'twenty-shared/utils';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { type MessageQueueJobProgressContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import {
  RECORD_EXPORT_MAX_DURATION_MS,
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
import { getRecordExportLocale } from 'src/engine/core-modules/record-export/utils/get-record-export-locale.util';

@Processor(MessageQueue.recordExportQueue)
export class GenerateRecordExportJob {
  constructor(
    private readonly recordExportWorkspaceService: RecordExportWorkspaceService,
    private readonly recordExportQueryService: RecordExportQueryService,
    private readonly i18nService: I18nService,
  ) {}

  @Process(GenerateRecordExportJob.name)
  async handle(
    recordExport: RecordExport,
    { updateProgress, abortSignal }: MessageQueueJobProgressContext,
  ): Promise<void> {
    const progress: RecordExportProgress = {
      processedRecordCount: 0,
      totalRecordCount: null,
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
      await this.recordExportWorkspaceService.writeFile({
        recordExport,
        csv: this.generateCsv({
          recordExport,
          context,
          progress,
          signal,
          updateProgress,
        }),
        signal,
      });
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
      await this.recordExportWorkspaceService.removeFile(recordExport);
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

  private async *generateCsv({
    recordExport,
    context,
    progress,
    signal,
    updateProgress,
  }: {
    recordExport: RecordExport;
    context: RecordExportQueryContext;
    progress: RecordExportProgress;
    signal: AbortSignal;
    updateProgress: MessageQueueJobProgressContext['updateProgress'];
  }): AsyncGenerator<string> {
    yield formatRecordExportHeader(context.columns);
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
      const page = await this.recordExportQueryService.readPage({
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
      for (const row of context.formatPage(page)) {
        yield row;
        progress.processedRecordCount++;
      }
      if (!page.results.pageInfo.hasNextPage) {
        break;
      }
      const endCursor = page.results.pageInfo.endCursor;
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
