import { Injectable } from '@nestjs/common';

import { type SendAppMessageAttachment } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { type InputSchema } from 'twenty-shared/workflow';

import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { type FileReference } from 'src/engine/core-modules/file/types/file-reference.type';
import { resolveFileReferences } from 'src/engine/core-modules/file/utils/resolve-file-references.util';
import { mapLogicFunctionFilesInputs } from 'src/engine/core-modules/logic-function/logic-function-files-input/utils/map-logic-function-files-inputs.util';
import { EMAIL_ATTACHMENT_FILE_FOLDERS } from 'src/engine/core-modules/tool/tools/email-tool/constants/email-attachment-file-folders.constant';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

@Injectable()
export class LogicFunctionFilesInputService {
  constructor(private readonly fileService: FileService) {}

  async resolveFilesInputs({
    input,
    inputSchema,
    workspaceId,
  }: {
    input: Record<string, unknown>;
    inputSchema: InputSchema | undefined;
    workspaceId: string;
  }): Promise<Record<string, unknown>> {
    const properties = inputSchema?.[0]?.properties;
    const fileReferencesById = new Map<string, FileReference>();

    const normalizedInput = mapLogicFunctionFilesInputs({
      input,
      properties,
      mapFiles: (files) => {
        const fileReferences = resolveFileReferences(files, {});

        for (const fileReference of fileReferences) {
          if (!fileReferencesById.has(fileReference.id)) {
            fileReferencesById.set(fileReference.id, fileReference);
          }
        }

        return fileReferences;
      },
    });

    if (fileReferencesById.size === 0) {
      return normalizedInput;
    }

    const fileDownloadsById = await this.getFileDownloadsByIdOrThrow({
      fileReferences: [...fileReferencesById.values()],
      workspaceId,
    });

    return mapLogicFunctionFilesInputs({
      input: normalizedInput,
      properties,
      mapFiles: (files) =>
        resolveFileReferences(files, {}).flatMap(
          ({ id }) => fileDownloadsById.get(id) ?? [],
        ),
    });
  }

  private async getFileDownloadsByIdOrThrow({
    fileReferences,
    workspaceId,
  }: {
    fileReferences: FileReference[];
    workspaceId: string;
  }): Promise<Map<string, SendAppMessageAttachment>> {
    const { fileDownloads, missingFileReferences } =
      await this.fileService.buildSignedFileDownloads({
        fileReferences,
        workspaceId,
        allowedFileFolders: EMAIL_ATTACHMENT_FILE_FOLDERS,
      });

    if (isNonEmptyArray(missingFileReferences)) {
      throw new LogicFunctionException(
        `Files not found: ${missingFileReferences
          .map(({ id, name }) => `${name} (${id})`)
          .join(', ')}`,
        LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
      );
    }

    return new Map(
      fileReferences.map(({ id }, index) => [id, fileDownloads[index]]),
    );
  }
}
