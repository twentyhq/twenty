import { promises as fs } from 'fs';
import { join } from 'path';

import { Logger } from '@nestjs/common';
import { isDefined } from 'twenty-shared/utils';

import { FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-max-file-size-bytes.constant';
import { FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-timeout-seconds.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { type FileTextExtractionDriver } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-driver.type';
import { type FileTextExtractionHandlerPayload } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-payload.type';
import { type FileTextExtractionHandlerResult } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-result.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { buildFileTextExtractionHandlerBundleOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/build-file-text-extraction-handler-bundle-or-throw.util';
import { getFileTextPartOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/get-file-text-part-or-throw.util';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { LOGIC_FUNCTION_TIMEOUT_ERROR_TYPE } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-timeout-error-type.constant';
import { LocalChildProcessRunnerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/services/local-child-process-runner.service';
import { buildLocalChildProcessEnv } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/utils/build-local-child-process-env.util';
import { buildLocalChildProcessNodeFlags } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/utils/build-local-child-process-node-flags.util';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

// A child process with Node's permission model and no network: a seat belt where Lambda is not available
export class LocalFileTextExtractionDriver implements FileTextExtractionDriver {
  private readonly logger = new Logger(LocalFileTextExtractionDriver.name);
  private readonly childProcessRunner: LocalChildProcessRunnerService;
  private readonly maxOldSpaceSizeMb: number;
  private handlerCodePromise: Promise<string> | undefined;

  constructor(
    private readonly fileService: FileService,
    {
      maxConcurrentExecutions,
      maxOldSpaceSizeMb,
    }: { maxConcurrentExecutions: number; maxOldSpaceSizeMb: number },
  ) {
    this.childProcessRunner = new LocalChildProcessRunnerService({
      maxConcurrentExecutions,
      maxOldSpaceSizeMb,
    });
    this.maxOldSpaceSizeMb = maxOldSpaceSizeMb;
  }

  async extractFileTextPart({
    file,
    workspaceId,
    offset,
    sheetName,
  }: {
    file: FileEntity;
    workspaceId: string;
    offset: number;
    sheetName?: string;
  }): Promise<FileTextPart> {
    const fileStream = await this.fileService.getFileStream({
      file,
      workspaceId,
    });

    if (!isDefined(fileStream)) {
      throw new FileTextExtractionException(
        `File ${file.id} has no content in storage`,
        FileTextExtractionExceptionCode.FILE_NOT_FOUND,
      );
    }

    const content = await streamToBuffer(
      fileStream.stream,
      FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES,
    );

    const payload: FileTextExtractionHandlerPayload = {
      source: { type: 'inline', base64Content: content.toString('base64') },
      mimeType: file.mimeType,
      offset,
      sheetName,
    };

    const temporaryDirManager = new TemporaryDirManager();

    try {
      const { sourceTemporaryDir } = await temporaryDirManager.init();
      const handlerPath = join(sourceTemporaryDir, 'index.js');
      const writableDirectory = join(sourceTemporaryDir, 'tmp');

      await fs.writeFile(handlerPath, await this.getHandlerCode());
      await fs.mkdir(writableDirectory);

      const runnerPath = await this.childProcessRunner.writeBootstrapRunner({
        dir: sourceTemporaryDir,
        builtFileAbsPath: handlerPath,
        handlerName: 'handler',
      });

      const { ok, result, errorType, error } =
        await this.childProcessRunner.runChild({
          runnerPath,
          executionDirectory: sourceTemporaryDir,
          env: buildLocalChildProcessEnv({
            hostEnv: process.env,
            functionEnv: {},
            temporaryDirectory: writableDirectory,
          }),
          nodeFlags: buildLocalChildProcessNodeFlags({
            readableDirectories: [sourceTemporaryDir],
            writableDirectory,
            shouldAllowNetwork: false,
            maxOldSpaceSizeMb: this.maxOldSpaceSizeMb,
          }),
          payload,
          timeoutMs: FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS * 1_000,
          maxOutputLength: 10_000,
        });

      if (!ok) {
        this.logger.error(
          `File text extraction process failed: ${error ?? 'no result'}`,
        );

        throw new FileTextExtractionException(
          'The file text extraction process failed',
          errorType === LOGIC_FUNCTION_TIMEOUT_ERROR_TYPE
            ? FileTextExtractionExceptionCode.TIMED_OUT
            : FileTextExtractionExceptionCode.EXTRACTION_FAILED,
        );
      }

      return getFileTextPartOrThrow(result as FileTextExtractionHandlerResult);
    } finally {
      await temporaryDirManager.clean();
    }
  }

  private getHandlerCode(): Promise<string> {
    if (!isDefined(this.handlerCodePromise)) {
      this.handlerCodePromise =
        buildFileTextExtractionHandlerBundleOrThrow().catch((error) => {
          this.handlerCodePromise = undefined;

          throw error;
        });
    }

    return this.handlerCodePromise;
  }
}
