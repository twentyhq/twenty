import { type FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { type FileTextExtractionDriver } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-driver.type';
import { type FileTextExtractionSource } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-source.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { FILE_TEXT_EXTRACTOR_LAMBDA_MAX_INLINE_CONTENT_BYTES } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/file-text-extractor-lambda-max-inline-content-bytes.constant';
import { type LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

export class LambdaFileTextExtractionDriver implements FileTextExtractionDriver {
  constructor(
    private readonly lambdaToolFunctions: LambdaToolFunctionsService,
    private readonly fileService: FileService,
  ) {}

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
    return this.lambdaToolFunctions.extractFileTextPart({
      workspaceId,
      source: await this.getSource({ file, workspaceId }),
      mimeType: file.mimeType,
      offset,
      sheetName,
    });
  }

  // The Lambda downloads S3 files itself; other storage hands over a stream it cannot reach
  private async getSource({
    file,
    workspaceId,
  }: {
    file: FileEntity;
    workspaceId: string;
  }): Promise<FileTextExtractionSource> {
    const [fileFolder] = file.path.split('/');

    const fileResponse = await this.fileService.getFilePresignedUrlOrStreamById(
      {
        fileId: file.id,
        workspaceId,
        fileFolder: fileFolder as FileFolder,
      },
    );

    if (!isDefined(fileResponse)) {
      throw new FileTextExtractionException(
        `File ${file.id} has no content in storage`,
        FileTextExtractionExceptionCode.FILE_NOT_FOUND,
      );
    }

    if (fileResponse.type === 'redirect') {
      return { type: 'presignedUrl', presignedUrl: fileResponse.presignedUrl };
    }

    if (file.size > FILE_TEXT_EXTRACTOR_LAMBDA_MAX_INLINE_CONTENT_BYTES) {
      fileResponse.stream.destroy();

      throw new FileTextExtractionException(
        `The file is larger than ${FILE_TEXT_EXTRACTOR_LAMBDA_MAX_INLINE_CONTENT_BYTES} bytes, the most that can be read from this storage`,
        FileTextExtractionExceptionCode.FILE_TOO_LARGE,
      );
    }

    const content = await streamToBuffer(
      fileResponse.stream,
      FILE_TEXT_EXTRACTOR_LAMBDA_MAX_INLINE_CONTENT_BYTES,
    );

    return { type: 'inline', base64Content: content.toString('base64') };
  }
}
