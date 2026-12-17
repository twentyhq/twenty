import { Injectable, Logger } from '@nestjs/common';

import { type FileFolder } from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { FILE_TEXT_EXTRACTION_ISOLATED_FUNCTION } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-isolated-function.constant';
import { FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-max-file-size-bytes.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { type FileTextExtractionHandlerPayload } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-payload.type';
import { type FileTextExtractionSource } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-source.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { getFileTextPartOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/get-file-text-part-or-throw.util';
import { isFileTextExtractable } from 'src/engine/core-modules/file-text-extraction/utils/is-file-text-extractable.util';
import { fileTextExtractionHandlerResultSchema } from 'src/engine/core-modules/file-text-extraction/zod-schemas/file-text-extraction-handler-result.zod-schema';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import {
  IsolatedFunctionException,
  IsolatedFunctionExceptionCode,
} from 'src/engine/core-modules/isolated-function/exceptions/isolated-function.exception';
import { IsolatedFunctionService } from 'src/engine/core-modules/isolated-function/services/isolated-function.service';
import { type IsolatedFunctionIsolation } from 'src/engine/core-modules/isolated-function/types/isolated-function-isolation.type';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

@Injectable()
export class FileTextExtractionService {
  private readonly logger = new Logger(FileTextExtractionService.name);

  constructor(
    private readonly isolatedFunctionService: IsolatedFunctionService,
    private readonly fileService: FileService,
    private readonly throttlerService: ThrottlerService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async extractFileTextPart({
    file,
    workspaceId,
    offset = 0,
    sheetName,
  }: {
    file: FileEntity;
    workspaceId: string;
    offset?: number;
    sheetName?: string;
  }): Promise<FileTextPart> {
    if (!isFileTextExtractable(file.mimeType)) {
      throw new FileTextExtractionException(
        `Files of type ${file.mimeType} cannot be read as text`,
        FileTextExtractionExceptionCode.UNSUPPORTED_FILE_TYPE,
      );
    }

    if (file.size > FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES) {
      throw new FileTextExtractionException(
        `The file is larger than ${FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES} bytes, the most that can be read as text`,
        FileTextExtractionExceptionCode.FILE_TOO_LARGE,
      );
    }

    if (!(await this.consumeThrottleToken(workspaceId))) {
      throw new FileTextExtractionException(
        'Too many files were read in this workspace in the last minute, try again later',
        FileTextExtractionExceptionCode.RATE_LIMITED,
      );
    }

    try {
      const { source, isolation } = await this.getSourceAndIsolation({
        file,
        workspaceId,
      });

      const payload: FileTextExtractionHandlerPayload = {
        source,
        mimeType: file.mimeType,
        offset,
        sheetName,
      };

      const handlerResult = await this.isolatedFunctionService.invoke({
        isolatedFunction: FILE_TEXT_EXTRACTION_ISOLATED_FUNCTION,
        workspaceId,
        payload,
        isolation,
      });

      return getFileTextPartOrThrow(
        fileTextExtractionHandlerResultSchema.parse(handlerResult),
      );
    } catch (error) {
      throw this.toFileTextExtractionException({ error, file, workspaceId });
    }
  }

  private async getSourceAndIsolation({
    file,
    workspaceId,
  }: {
    file: FileEntity;
    workspaceId: string;
  }): Promise<{
    source: FileTextExtractionSource;
    isolation: IsolatedFunctionIsolation;
  }> {
    const [fileFolder] = file.path.split('/');

    const fileResponse = await this.fileService.getFilePresignedUrlOrStreamById(
      {
        fileId: file.id,
        workspaceId,
        fileFolder: fileFolder as FileFolder,
      },
    );

    if (fileResponse?.type === 'redirect') {
      const isolation: IsolatedFunctionIsolation = {
        egress: {
          type: 'allowlist',
          allowedOutboundHosts: [new URL(fileResponse.presignedUrl).hostname],
        },
      };

      if (this.isolatedFunctionService.canEnforce(isolation)) {
        return {
          source: {
            type: 'presignedUrl',
            presignedUrl: fileResponse.presignedUrl,
          },
          isolation,
        };
      }
    }

    const fileStream =
      fileResponse?.type === 'stream'
        ? fileResponse
        : await this.fileService.getFileStream({ file, workspaceId });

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

    return {
      source: { type: 'inline', base64Content: content.toString('base64') },
      isolation: { egress: { type: 'denyAll' } },
    };
  }

  private toFileTextExtractionException({
    error,
    file,
    workspaceId,
  }: {
    error: unknown;
    file: FileEntity;
    workspaceId: string;
  }): FileTextExtractionException {
    if (error instanceof FileTextExtractionException) {
      return error;
    }

    if (error instanceof IsolatedFunctionException) {
      switch (error.code) {
        case IsolatedFunctionExceptionCode.ISOLATION_NOT_ENFORCEABLE:
          return new FileTextExtractionException(
            'Files cannot be read as text on this server, use code_interpreter instead',
            FileTextExtractionExceptionCode.EXTRACTION_UNAVAILABLE,
          );
        case IsolatedFunctionExceptionCode.TIMED_OUT:
          return new FileTextExtractionException(
            'Reading the file took too long',
            FileTextExtractionExceptionCode.TIMED_OUT,
          );
        case IsolatedFunctionExceptionCode.PAYLOAD_TOO_LARGE:
          return new FileTextExtractionException(
            'The file is too large to be read from this storage',
            FileTextExtractionExceptionCode.FILE_TOO_LARGE,
          );
        case IsolatedFunctionExceptionCode.HANDLER_BUILD_FAILED:
        case IsolatedFunctionExceptionCode.INVOKE_FAILED:
          break;
        default:
          assertUnreachable(error.code);
      }
    }

    // Callers show the message to the model, and AWS and storage errors carry internals
    this.logger.error(
      `Could not extract the text of file ${file.id} in workspace ${workspaceId}`,
      error instanceof Error ? error.stack : String(error),
    );

    return new FileTextExtractionException(
      'The text of the file could not be read',
      FileTextExtractionExceptionCode.EXTRACTION_FAILED,
    );
  }

  private async consumeThrottleToken(workspaceId: string): Promise<boolean> {
    const admittedCount = await this.throttlerService.tokenBucketConsumeUpTo(
      `${workspaceId}-file-text-extraction`,
      1,
      this.twentyConfigService.get('FILE_TEXT_EXTRACTION_THROTTLE_LIMIT'),
      this.twentyConfigService.get('FILE_TEXT_EXTRACTION_THROTTLE_TTL'),
    );

    return admittedCount === 1;
  }
}
