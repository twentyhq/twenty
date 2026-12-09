import { Injectable } from '@nestjs/common';

import { type EmailAttachment, FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  type InputSchema,
  type WorkflowActionFile,
} from 'twenty-shared/workflow';

import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { resolveFileReferences } from 'src/engine/core-modules/file/utils/resolve-file-references.util';
import { mapLogicFunctionFilesInputs } from 'src/engine/core-modules/logic-function/logic-function-files-input/utils/map-logic-function-files-inputs.util';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

const LOGIC_FUNCTION_FILE_INPUT_FOLDERS = [
  FileFolder.Workflow,
  FileFolder.FilesField,
  FileFolder.EmailAttachment,
];

@Injectable()
export class LogicFunctionFilesInputService {
  constructor(
    private readonly fileService: FileService,
    private readonly fileUrlService: FileUrlService,
  ) {}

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
    const fileReferences: EmailAttachment[] = [];

    const normalizedInput = mapLogicFunctionFilesInputs({
      input,
      properties,
      mapFiles: (files) => {
        const normalizedFiles = resolveFileReferences(files, {});

        fileReferences.push(...normalizedFiles);

        return normalizedFiles;
      },
    });

    if (fileReferences.length === 0) {
      return normalizedInput;
    }

    const workflowActionFilesById = await this.getWorkflowActionFilesById({
      fileReferences,
      workspaceId,
    });

    return mapLogicFunctionFilesInputs({
      input: normalizedInput,
      properties,
      mapFiles: (files) =>
        resolveFileReferences(files, {}).flatMap(
          ({ id }) => workflowActionFilesById.get(id) ?? [],
        ),
    });
  }

  private async getWorkflowActionFilesById({
    fileReferences,
    workspaceId,
  }: {
    fileReferences: EmailAttachment[];
    workspaceId: string;
  }): Promise<Map<string, WorkflowActionFile>> {
    const files = await this.fileService.getFilesByIds({
      fileIds: [...new Set(fileReferences.map(({ id }) => id))],
      workspaceId,
      allowedFileFolders: LOGIC_FUNCTION_FILE_INPUT_FOLDERS,
    });

    const filesById = new Map(files.map((file) => [file.id, file]));

    const missingFileReferences = fileReferences.filter(
      ({ id }) => !filesById.has(id),
    );

    if (missingFileReferences.length > 0) {
      throw new LogicFunctionException(
        `Files not found: ${missingFileReferences
          .map(({ id, name }) => `${name} (${id})`)
          .join(', ')}`,
        LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
      );
    }

    const namesById = new Map(fileReferences.map(({ id, name }) => [id, name]));

    const workflowActionFiles = await Promise.all(
      files.map(async (file): Promise<WorkflowActionFile> => {
        const fileFolder = LOGIC_FUNCTION_FILE_INPUT_FOLDERS.find(
          (allowedFileFolder) => file.path.startsWith(`${allowedFileFolder}/`),
        );

        if (!isDefined(fileFolder)) {
          throw new LogicFunctionException(
            `File not found: ${file.id}`,
            LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
          );
        }

        return {
          id: file.id,
          name: namesById.get(file.id) ?? file.id,
          mimeType: file.mimeType,
          size: file.size,
          url: await this.fileUrlService.signFileByIdUrl({
            fileId: file.id,
            workspaceId,
            fileFolder,
          }),
        };
      }),
    );

    return new Map(
      workflowActionFiles.map((workflowActionFile) => [
        workflowActionFile.id,
        workflowActionFile,
      ]),
    );
  }
}
