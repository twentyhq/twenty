import { Injectable, Logger } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type McpReadFileInput } from 'src/engine/api/mcp/types/mcp-read-file-input.type';
import { type McpReadFileResult } from 'src/engine/api/mcp/types/mcp-read-file-result.type';
import { type ReadableFileKind } from 'src/engine/api/mcp/types/readable-file-kind.type';
import { extractDocxText } from 'src/engine/api/mcp/utils/extract-docx-text.util';
import { extractPdfText } from 'src/engine/api/mcp/utils/extract-pdf-text.util';
import { extractXlsxText } from 'src/engine/api/mcp/utils/extract-xlsx-text.util';
import { getFilesOfRecordField } from 'src/engine/api/mcp/utils/get-files-of-record-field.util';
import { getReadableFileKind } from 'src/engine/api/mcp/utils/get-readable-file-kind.util';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

const ONE_MEGABYTE = 1024 * 1024;
const MAX_DOCUMENT_SIZE_BYTES = 32 * ONE_MEGABYTE;
// Its base64 stays under the 5 MB per-image limit Claude has on Amazon Bedrock
const MAX_IMAGE_SIZE_BYTES = 3.75 * ONE_MEGABYTE;
// Keeps one result under the 10,000-token warning Claude Code shows for MCP output
const MAX_CHARACTERS_PER_READ = 30_000;

const failure = (error: string): McpReadFileResult => ({
  success: false,
  message: 'Could not read this file',
  error,
});

const tooLargeOrUnreadable = (maxFileSizeBytes: number) =>
  failure(
    `This file could not be read. Files up to ${maxFileSizeBytes / ONE_MEGABYTE} MB can be read.`,
  );

@Injectable()
export class McpFileReaderService {
  private readonly logger = new Logger(McpFileReaderService.name);

  constructor(
    private readonly fileService: FileService,
    private readonly toolRegistryService: ToolRegistryService,
  ) {}

  async readFile({
    objectName,
    recordId,
    fieldName,
    fileId,
    offset,
    toolContext,
  }: McpReadFileInput & {
    toolContext: ToolContext;
  }): Promise<McpReadFileResult> {
    const { workspaceId } = toolContext;

    const recordOutput =
      await this.toolRegistryService.resolveAndExecuteDatabaseCrud({
        objectName,
        operation: 'find_one',
        args: { id: recordId, select: [fieldName] },
        context: toolContext,
      });

    if (!recordOutput.success) {
      return failure(recordOutput.error ?? recordOutput.message);
    }

    const filesOfField = getFilesOfRecordField({
      findOneResult: recordOutput.result,
      fieldName,
    });

    if (!isNonEmptyArray(filesOfField)) {
      return failure(
        `The field "${fieldName}" of this record holds no files. Pass a FILES field, such as "file" on an attachment.`,
      );
    }

    const pickFileFailure = failure(
      `Pass the fileId of one of the files in this field: ${filesOfField
        .map((fileEntry) => `${fileEntry.fileId} (${fileEntry.label})`)
        .join(', ')}.`,
    );

    if (!isDefined(fileId) && filesOfField.length > 1) {
      return pickFileFailure;
    }

    const fileOfField = filesOfField.find(
      (fileEntry) => !isDefined(fileId) || fileEntry.fileId === fileId,
    );

    if (!isDefined(fileOfField)) {
      return pickFileFailure;
    }

    const file = await this.fileService.getFileById({
      fileId: fileOfField.fileId,
      workspaceId,
      allowedFileFolders: [FileFolder.FilesField],
    });

    if (!isDefined(file)) {
      return failure('This file no longer exists.');
    }

    const fileKind = getReadableFileKind(file.mimeType);

    if (!isDefined(fileKind)) {
      return failure(
        `Reading ${file.mimeType} files is not supported. Give the user the file link instead.`,
      );
    }

    switch (fileKind) {
      case 'image':
        return this.readImage({ file, workspaceId });
      case 'pdf':
      case 'docx':
      case 'xlsx':
      case 'text':
        return this.readDocument({ file, fileKind, offset, workspaceId });
    }
  }

  private async readImage({
    file,
    workspaceId,
  }: {
    file: FileEntity;
    workspaceId: string;
  }): Promise<McpReadFileResult> {
    const fileBytes = await this.readFileBytes({
      file,
      workspaceId,
      maxFileSizeBytes: MAX_IMAGE_SIZE_BYTES,
    });

    if (!isDefined(fileBytes)) {
      return tooLargeOrUnreadable(MAX_IMAGE_SIZE_BYTES);
    }

    return {
      success: true,
      kind: 'image',
      message: 'The image follows.',
      mimeType: file.mimeType,
      imageBase64: fileBytes.toString('base64'),
    };
  }

  private async readDocument({
    file,
    fileKind,
    offset,
    workspaceId,
  }: {
    file: FileEntity;
    fileKind: Exclude<ReadableFileKind, 'image'>;
    offset: number;
    workspaceId: string;
  }): Promise<McpReadFileResult> {
    const fileBytes = await this.readFileBytes({
      file,
      workspaceId,
      maxFileSizeBytes: MAX_DOCUMENT_SIZE_BYTES,
    });

    if (!isDefined(fileBytes)) {
      return tooLargeOrUnreadable(MAX_DOCUMENT_SIZE_BYTES);
    }

    const fileText = await this.extractText({ fileKind, fileBytes }).catch(
      (error) => {
        this.logger.warn(
          `Could not extract the text of file ${file.id}`,
          error,
        );

        return null;
      },
    );

    if (!isDefined(fileText)) {
      return failure('This file could not be parsed, it may be damaged.');
    }

    if (fileText.trim() === '') {
      return failure(
        'This file has no text to read, for example a scanned PDF. Do not guess its content.',
      );
    }

    if (offset >= fileText.length) {
      return failure(
        `The offset ${offset} is past the end of this file, which has ${fileText.length} characters.`,
      );
    }

    const endOffset = Math.min(
      offset + MAX_CHARACTERS_PER_READ,
      fileText.length,
    );

    const continuation =
      endOffset < fileText.length
        ? ` Call read_file again with offset ${endOffset} to read the rest.`
        : '';

    return {
      success: true,
      kind: 'text',
      message: `Characters ${offset} to ${endOffset} of ${fileText.length}.${continuation}`,
      text: fileText.slice(offset, endOffset),
    };
  }

  private async extractText({
    fileKind,
    fileBytes,
  }: {
    fileKind: Exclude<ReadableFileKind, 'image'>;
    fileBytes: Buffer;
  }): Promise<string> {
    switch (fileKind) {
      case 'pdf':
        return extractPdfText(fileBytes);
      case 'docx':
        return extractDocxText(fileBytes);
      case 'xlsx':
        return extractXlsxText(fileBytes);
      case 'text':
        return fileBytes.toString('utf8');
    }
  }

  private async readFileBytes({
    file,
    workspaceId,
    maxFileSizeBytes,
  }: {
    file: FileEntity;
    workspaceId: string;
    maxFileSizeBytes: number;
  }): Promise<Buffer | null> {
    try {
      const fileContent = await this.fileService.getFileStream({
        file,
        workspaceId,
      });

      return isDefined(fileContent)
        ? await streamToBuffer(fileContent.stream, maxFileSizeBytes)
        : null;
    } catch (error) {
      this.logger.warn(`Could not read file ${file.id} for MCP`, error);

      return null;
    }
  }
}
