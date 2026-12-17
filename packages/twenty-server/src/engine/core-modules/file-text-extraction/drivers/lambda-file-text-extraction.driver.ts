import { type FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-timeout-seconds.constant';
import { FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extractor-function-name-prefix.constant';
import { FILE_TEXT_EXTRACTOR_LAMBDA_INVOKE_TIMEOUT_MS } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extractor-lambda-invoke-timeout-ms.constant';
import { FILE_TEXT_EXTRACTOR_LAMBDA_MAX_INLINE_CONTENT_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extractor-lambda-max-inline-content-bytes.constant';
import { FILE_TEXT_EXTRACTOR_LAMBDA_MEMORY_MB } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extractor-lambda-memory-mb.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { type FileTextExtractionDriver } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-driver.type';
import { type FileTextExtractionHandlerPayload } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-payload.type';
import { type FileTextExtractionHandlerResult } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-result.type';
import { type FileTextExtractionSource } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-source.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { buildFileTextExtractionHandlerBundleOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/build-file-text-extraction-handler-bundle-or-throw.util';
import { getFileTextPartOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/get-file-text-part-or-throw.util';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { type LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { type LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import { type TenantIsolatedToolFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/tenant-isolated-tool-function.type';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

const FILE_TEXT_EXTRACTOR_TOOL_FUNCTION: TenantIsolatedToolFunction = {
  functionNamePrefix: FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX,
  buildHandlerCode: buildFileTextExtractionHandlerBundleOrThrow,
  memoryMb: FILE_TEXT_EXTRACTOR_LAMBDA_MEMORY_MB,
  timeoutSeconds: FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS,
  invokeTimeoutMs: FILE_TEXT_EXTRACTOR_LAMBDA_INVOKE_TIMEOUT_MS,
};

export class LambdaFileTextExtractionDriver implements FileTextExtractionDriver {
  constructor(
    private readonly lambdaToolFunctions: LambdaToolFunctionsService,
    private readonly lambdaNetworkService: LambdaNetworkService,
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
    const source = await this.getSource({ file, workspaceId });

    const payload: FileTextExtractionHandlerPayload = {
      source,
      mimeType: file.mimeType,
      offset,
      sheetName,
      egressProxyUrl: await this.getEgressProxyUrl({ source, workspaceId }),
    };

    const resultPayload = await this.lambdaToolFunctions
      .invokeTenantIsolatedToolFunction({
        toolFunction: FILE_TEXT_EXTRACTOR_TOOL_FUNCTION,
        tenantId: workspaceId,
        payload,
      })
      .catch((error: unknown) => {
        if (
          error instanceof LogicFunctionException &&
          error.code ===
            LogicFunctionExceptionCode.LOGIC_FUNCTION_EXECUTION_TIMEOUT
        ) {
          throw new FileTextExtractionException(
            'Reading the file took too long',
            FileTextExtractionExceptionCode.TIMED_OUT,
          );
        }

        throw error;
      });

    const handlerResult: FileTextExtractionHandlerResult =
      JSON.parse(resultPayload);

    return getFileTextPartOrThrow(handlerResult);
  }

  // The token only lets the Lambda reach the storage host of this one link
  private async getEgressProxyUrl({
    source,
    workspaceId,
  }: {
    source: FileTextExtractionSource;
    workspaceId: string;
  }): Promise<string | undefined> {
    if (source.type === 'inline') {
      return undefined;
    }

    return this.lambdaNetworkService.getEgressProxyUrl({
      workspaceId,
      logicFunctionId: FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX,
      allowedOutboundHosts: [new URL(source.presignedUrl).hostname],
      timeoutMs: FILE_TEXT_EXTRACTION_TIMEOUT_SECONDS * 1_000,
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
