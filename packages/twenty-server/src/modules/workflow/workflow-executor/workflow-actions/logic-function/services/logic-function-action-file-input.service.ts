import { Injectable } from '@nestjs/common';

import { type SendAppMessageAttachment } from 'twenty-shared/application';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { type InputSchema } from 'twenty-shared/workflow';

import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { EMAIL_ATTACHMENT_FILE_FOLDERS } from 'src/engine/core-modules/tool/tools/email-tool/constants/email-attachment-file-folders.const';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { collectFilesInputValues } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/collect-files-input-values.util';
import { mapFilesInputs } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/map-files-inputs.util';
import { toEmailAttachments } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/utils/to-email-attachments.util';

type DownloadableFile = Omit<SendAppMessageAttachment, 'filename'>;

@Injectable()
export class LogicFunctionActionFileInputService {
  constructor(
    private readonly fileService: FileService,
    private readonly fileUrlService: FileUrlService,
  ) {}

  // A logic function cannot read workspace files, so it gets a signed URL for each
  async resolveFilesInputsOrThrow({
    inputSchema,
    logicFunctionInput,
    workspaceId,
  }: {
    inputSchema: InputSchema | undefined;
    logicFunctionInput: Record<string, unknown>;
    workspaceId: string;
  }): Promise<Record<string, unknown>> {
    const properties = inputSchema?.[0]?.properties;

    if (!isDefined(properties)) {
      return logicFunctionInput;
    }

    const attachments = collectFilesInputValues({
      properties,
      input: logicFunctionInput,
    }).flatMap(toEmailAttachments);

    const downloadableFileById = await this.findDownloadableFileById({
      fileIds: attachments.map(({ id }) => id),
      workspaceId,
    });

    const missingAttachments = attachments.filter(
      ({ id }) => !downloadableFileById.has(id),
    );

    if (missingAttachments.length > 0) {
      throw new WorkflowStepExecutorException(
        `File(s) not found: ${missingAttachments.map(({ name, id }) => `${name} (${id})`).join(', ')}`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    return mapFilesInputs({
      properties,
      input: logicFunctionInput,
      mapFilesInput: (value): SendAppMessageAttachment[] =>
        toEmailAttachments(value).flatMap(({ id, name }) => {
          const downloadableFile = downloadableFileById.get(id);

          return isDefined(downloadableFile)
            ? [{ filename: name, ...downloadableFile }]
            : [];
        }),
    });
  }

  private async findDownloadableFileById({
    fileIds,
    workspaceId,
  }: {
    fileIds: string[];
    workspaceId: string;
  }): Promise<Map<string, DownloadableFile>> {
    const files = await this.fileService.getFilesByIds({
      fileIds: [...new Set(fileIds)].filter(isValidUuid),
      workspaceId,
      allowedFileFolders: EMAIL_ATTACHMENT_FILE_FOLDERS,
    });

    const downloadableFiles = await Promise.all(
      files.map(async ({ id, path, mimeType, size }) => {
        const fileFolder = EMAIL_ATTACHMENT_FILE_FOLDERS.find(
          (allowedFileFolder) => path.startsWith(`${allowedFileFolder}/`),
        );

        if (!isDefined(fileFolder)) {
          return undefined;
        }

        const downloadUrl = await this.fileUrlService.signFileByIdUrl({
          fileId: id,
          workspaceId,
          fileFolder,
        });

        return [id, { contentType: mimeType, size, downloadUrl }] as const;
      }),
    );

    return new Map(downloadableFiles.filter(isDefined));
  }
}
