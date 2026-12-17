import { Injectable, Logger } from '@nestjs/common';

import { FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-max-file-size-bytes.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { FileTextExtractionDriverFactory } from 'src/engine/core-modules/file-text-extraction/file-text-extraction-driver.factory';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { isFileTextExtractable } from 'src/engine/core-modules/file-text-extraction/utils/is-file-text-extractable.util';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class FileTextExtractionService {
  private readonly logger = new Logger(FileTextExtractionService.name);

  constructor(
    private readonly fileTextExtractionDriverFactory: FileTextExtractionDriverFactory,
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

    return this.fileTextExtractionDriverFactory
      .getCurrentDriver()
      .extractFileTextPart({ file, workspaceId, offset, sheetName })
      .catch((error: unknown) => {
        if (error instanceof FileTextExtractionException) {
          throw error;
        }

        // Callers show the message to the model, and AWS and storage errors carry internals
        this.logger.error(
          `Could not extract the text of file ${file.id} in workspace ${workspaceId}`,
          error instanceof Error ? error.stack : String(error),
        );

        throw new FileTextExtractionException(
          'The text of the file could not be read',
          FileTextExtractionExceptionCode.EXTRACTION_FAILED,
        );
      });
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
