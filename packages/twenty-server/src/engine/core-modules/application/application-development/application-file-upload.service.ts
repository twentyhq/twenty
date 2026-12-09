import { Injectable } from '@nestjs/common';

import bytes from 'bytes';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { ALLOWED_APPLICATION_FILE_FOLDERS } from 'src/engine/core-modules/application/application-development/constants/application-development.constants';
import { CompleteApplicationFileUploadsResultDTO } from 'src/engine/core-modules/application/application-development/dtos/complete-application-file-uploads-result.dto';
import { CreateApplicationFileUploadsResultDTO } from 'src/engine/core-modules/application/application-development/dtos/create-application-file-uploads-result.dto';
import { type ApplicationFileUploadRequestInput } from 'src/engine/core-modules/application/application-development/dtos/create-application-file-uploads.input';
import { type ApplicationFileChecksumInput } from 'src/engine/core-modules/application/application-development/dtos/find-unchanged-application-files.input';
import { type UnchangedApplicationFileDTO } from 'src/engine/core-modules/application/application-development/dtos/unchanged-application-file.dto';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationLookupService } from 'src/engine/core-modules/application/application-lookup/application-lookup.service';
import { settings } from 'src/engine/constants/settings';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { validateFilePath } from 'src/engine/core-modules/file-storage/utils/validate-file-path.util';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import {
  type BatchUploadTargetRequest,
  FileUploadTargetService,
} from 'src/engine/core-modules/file/file-upload/services/file-upload-target.service';
import { FileUploadCompletionService } from 'src/engine/core-modules/file/file-upload/services/file-upload-completion.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const APPLICATION_FILE_SETTINGS = {
  isTemporaryFile: false,
  toDelete: false,
} as const;

@Injectable()
export class ApplicationFileUploadService {
  constructor(
    private readonly applicationLookupService: ApplicationLookupService,
    private readonly fileStorageService: FileStorageService,
    private readonly fileUploadTargetService: FileUploadTargetService,
    private readonly fileUploadCompletionService: FileUploadCompletionService,
    @InjectWorkspaceScopedRepository(FileEntity)
    private readonly fileRepository: WorkspaceScopedRepository<FileEntity>,
  ) {}

  async createApplicationFileUploads({
    workspaceId,
    applicationUniversalIdentifier,
    files,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    files: ApplicationFileUploadRequestInput[];
  }): Promise<CreateApplicationFileUploadsResultDTO> {
    const application = await this.findApplicationOrThrow({
      workspaceId,
      applicationUniversalIdentifier,
    });

    const maxFileSize = bytes(settings.storage.maxDirectUploadFileSize) ?? 0;

    const result: CreateApplicationFileUploadsResultDTO = {
      targets: [],
      errors: [],
    };

    const validFiles: ApplicationFileUploadRequestInput[] = [];

    for (const file of files) {
      const validationError = this.getFileValidationError(file, maxFileSize);

      if (isDefined(validationError)) {
        result.errors.push({
          fileFolder: file.fileFolder,
          filePath: file.filePath,
          message: validationError,
        });
        continue;
      }

      validFiles.push(file);
    }

    const requests: BatchUploadTargetRequest[] = validFiles.map((file) => ({
      workspaceId,
      applicationUniversalIdentifier,
      applicationId: application.id,
      fileFolder: file.fileFolder,
      resourcePath: file.filePath,
      size: file.size,
      settings: APPLICATION_FILE_SETTINGS,
    }));

    const batchResults =
      await this.fileUploadTargetService.createUploadTargetsBatch(requests);

    batchResults.forEach((batchResult, index) => {
      const file = validFiles[index];

      if (batchResult.success) {
        result.targets.push({
          ...batchResult.value,
          fileFolder: file.fileFolder,
          filePath: file.filePath,
        });
      } else {
        result.errors.push({
          fileFolder: file.fileFolder,
          filePath: file.filePath,
          message: batchResult.error,
        });
      }
    });

    return result;
  }

  // shortcut: a file the server rewrites on upload (a sanitized SVG) never matches and uploads every time; upgrade if those get large.
  async findUnchangedApplicationFiles({
    workspaceId,
    applicationUniversalIdentifier,
    files,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    files: ApplicationFileChecksumInput[];
  }): Promise<UnchangedApplicationFileDTO[]> {
    const application = await this.findApplicationOrThrow({
      workspaceId,
      applicationUniversalIdentifier,
    });

    const validFiles = files.filter(
      (file) => !isDefined(this.getFileLocationValidationError(file)),
    );

    const unchangedFlags =
      await this.fileStorageService.areUploadedFileContentsUnchanged({
        workspaceId,
        applicationUniversalIdentifier,
        applicationId: application.id,
        files: validFiles.map((file) => ({
          fileFolder: file.fileFolder,
          resourcePath: file.filePath,
          contentSha256: file.sha256,
        })),
      });

    return validFiles
      .filter((_file, index) => unchangedFlags[index])
      .map(({ fileFolder, filePath }) => ({ fileFolder, filePath }));
  }

  async completeApplicationFileUploads({
    workspaceId,
    applicationUniversalIdentifier,
    fileIds,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    fileIds: string[];
  }): Promise<CompleteApplicationFileUploadsResultDTO> {
    const application = await this.findApplicationOrThrow({
      workspaceId,
      applicationUniversalIdentifier,
    });

    const files = await this.fileRepository.find(workspaceId, {
      where: { id: In(fileIds), applicationId: application.id },
    });

    const result: CompleteApplicationFileUploadsResultDTO = {
      files: [],
      errors: [],
    };

    const foundFileIds = new Set(files.map((file) => file.id));

    for (const fileId of fileIds) {
      if (!foundFileIds.has(fileId)) {
        result.errors.push({
          fileId,
          message: 'No pending upload found for this file.',
        });
      }
    }

    const batchResults =
      await this.fileUploadCompletionService.completeUploadsBatch(
        files.map((file) => ({
          workspaceId,
          applicationUniversalIdentifier,
          file,
        })),
      );

    batchResults.forEach((batchResult, index) => {
      const file = files[index];

      if (batchResult.success) {
        result.files.push(batchResult.value);
      } else {
        result.errors.push({ fileId: file.id, message: batchResult.error });
      }
    });

    return result;
  }

  private getFileLocationValidationError(
    file: Pick<ApplicationFileUploadRequestInput, 'fileFolder' | 'filePath'>,
  ): string | undefined {
    if (!ALLOWED_APPLICATION_FILE_FOLDERS.includes(file.fileFolder)) {
      return `Invalid fileFolder for application file upload. Allowed values: ${ALLOWED_APPLICATION_FILE_FOLDERS.join(', ')}`;
    }

    const pathValidationResult = validateFilePath({
      resourcePath: file.filePath,
      fileFolder: file.fileFolder,
    });

    return pathValidationResult.isValid
      ? undefined
      : pathValidationResult.error;
  }

  private getFileValidationError(
    file: ApplicationFileUploadRequestInput,
    maxFileSize: number,
  ): string | undefined {
    const locationValidationError = this.getFileLocationValidationError(file);

    if (isDefined(locationValidationError)) {
      return locationValidationError;
    }

    if (file.size > maxFileSize) {
      return `File "${file.filePath}" is ${file.size} bytes, above the ${maxFileSize} bytes limit.`;
    }

    return undefined;
  }

  private async findApplicationOrThrow({
    workspaceId,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
  }) {
    const application =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
        workspaceId,
      });

    if (!isDefined(application)) {
      throw new ApplicationException(
        'Application not found in workspace.',
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return application;
  }
}
