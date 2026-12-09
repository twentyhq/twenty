import { Injectable } from '@nestjs/common';

import { type SendAppMessageAttachment } from 'twenty-shared/application';
import { type EmailAttachment } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { EMAIL_ATTACHMENT_FILE_FOLDERS } from 'src/engine/core-modules/tool/tools/email-tool/constants/email-attachment-file-folders.const';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';

@Injectable()
export class LogicFunctionActionFileInputService {
  constructor(
    private readonly fileService: FileService,
    private readonly fileUrlService: FileUrlService,
  ) {}

  // A logic function cannot read workspace files, so it gets a signed URL for each
  async buildDownloadableFilesOrThrow({
    files,
    workspaceId,
  }: {
    files: EmailAttachment[];
    workspaceId: string;
  }): Promise<SendAppMessageAttachment[]> {
    return Promise.all(
      files.map(async ({ id, name }) => {
        const file = await this.fileService.getFileById({
          fileId: id,
          workspaceId,
          allowedFileFolders: EMAIL_ATTACHMENT_FILE_FOLDERS,
        });
        const fileFolder = EMAIL_ATTACHMENT_FILE_FOLDERS.find(
          (allowedFileFolder) => file?.path.startsWith(`${allowedFileFolder}/`),
        );

        if (!isDefined(file) || !isDefined(fileFolder)) {
          throw new WorkflowStepExecutorException(
            `File not found: ${name} (${id})`,
            WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
          );
        }

        return {
          filename: name,
          contentType: file.mimeType,
          size: file.size,
          downloadUrl: await this.fileUrlService.signFileByIdUrl({
            fileId: id,
            workspaceId,
            fileFolder,
          }),
        };
      }),
    );
  }
}
