import { Injectable, Logger } from '@nestjs/common';

import { type Readable } from 'stream';

import { type SendAppMessageAttachment } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, Like } from 'typeorm';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { fileFolderConfigs } from 'src/engine/core-modules/file/interfaces/file-folder.interface';
import {
  FileException,
  FileExceptionCode,
} from 'src/engine/core-modules/file/file.exception';
import { FileRemoteContentService } from 'src/engine/core-modules/file/file-remote-content/services/file-remote-content.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { type FileResponse } from 'src/engine/core-modules/file/types/file-response.type';
import { type FileReference } from 'src/engine/core-modules/file/types/file-reference.type';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { getContentDisposition } from 'src/engine/core-modules/file/utils/get-content-disposition.util';
import { removeFileFolderFromFileEntityPath } from 'src/engine/core-modules/file/utils/remove-file-folder-from-file-entity-path.util';
import { resolveByteRange } from 'src/engine/core-modules/file/utils/resolve-byte-range.util';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

@Injectable()
export class FileService {
  private readonly logger = new Logger(FileService.name);

  constructor(
    private readonly jwtWrapperService: JwtWrapperService,
    private readonly fileStorageService: FileStorageService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly fileRemoteContentService: FileRemoteContentService,
    private readonly fileUrlService: FileUrlService,
    @InjectWorkspaceScopedRepository(FileEntity)
    private readonly fileRepository: WorkspaceScopedRepository<FileEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
  ) {}

  async getFilePresignedUrlOrStreamByPath({
    workspaceId,
    applicationId,
    filepath,
    fileFolder,
  }: {
    workspaceId: string;
    applicationId: string;
    filepath: string;
    fileFolder: FileFolder;
  }): Promise<FileResponse | null> {
    const application = await this.applicationRepository.findOne(workspaceId, {
      where: {
        id: applicationId,
      },
    });

    if (application === null) {
      return null;
    }

    const file = await this.fileRepository.findOne(workspaceId, {
      where: {
        path: `${fileFolder}/${filepath}`,
        applicationId,
        status: FILE_STATUS.UPLOADED,
      },
    });

    if (file === null) {
      return null;
    }

    return this.getFilePresignedUrlOrStream({
      resourcePath: filepath,
      fileFolder,
      applicationUniversalIdentifier: application.universalIdentifier,
      workspaceId,
      mimeType: file.mimeType,
    });
  }

  async getFileById({
    fileId,
    workspaceId,
    allowedFileFolders,
  }: {
    fileId: string;
    workspaceId: string;
    allowedFileFolders: FileFolder[];
  }): Promise<FileEntity | null> {
    if (!isDefined(fileId)) {
      return null;
    }

    const file = await this.fileRepository.findOne(workspaceId, {
      where: {
        id: fileId,
        status: In([FILE_STATUS.UPLOADED, FILE_STATUS.REMOTE]),
      },
    });

    if (file === null) {
      return null;
    }

    return this.isFileInAllowedFileFolders({ file, allowedFileFolders })
      ? file
      : null;
  }

  async getFilesByIds({
    fileIds,
    workspaceId,
    allowedFileFolders,
  }: {
    fileIds: string[];
    workspaceId: string;
    allowedFileFolders: FileFolder[];
  }): Promise<FileEntity[]> {
    if (!isNonEmptyArray(fileIds)) {
      return [];
    }

    const files = await this.fileRepository.find(workspaceId, {
      where: {
        id: In(fileIds),
        status: In([FILE_STATUS.UPLOADED, FILE_STATUS.REMOTE]),
      },
    });

    return files.filter((file) =>
      this.isFileInAllowedFileFolders({ file, allowedFileFolders }),
    );
  }

  async buildSignedFileDownloads({
    fileReferences,
    workspaceId,
    allowedFileFolders,
  }: {
    fileReferences: FileReference[];
    workspaceId: string;
    allowedFileFolders: FileFolder[];
  }): Promise<{
    fileDownloads: SendAppMessageAttachment[];
    missingFileReferences: FileReference[];
  }> {
    const files = await this.getFilesByIds({
      fileIds: fileReferences.map(({ id }) => id),
      workspaceId,
      allowedFileFolders,
    });
    const filesById = new Map(files.map((file) => [file.id, file]));

    const missingFileReferences = fileReferences.filter(
      ({ id }) => !filesById.has(id),
    );

    if (isNonEmptyArray(missingFileReferences)) {
      return { fileDownloads: [], missingFileReferences };
    }

    const fileDownloads = await Promise.all(
      fileReferences.flatMap(({ id, name }) => {
        const file = filesById.get(id);
        const fileFolder = allowedFileFolders.find((allowedFileFolder) =>
          file?.path.startsWith(`${allowedFileFolder}/`),
        );

        if (!isDefined(file) || !isDefined(fileFolder)) {
          return [];
        }

        return [
          this.fileUrlService
            .signFileByIdUrl({ fileId: id, workspaceId, fileFolder })
            .then((downloadUrl): SendAppMessageAttachment => ({
              filename: name,
              contentType: file.mimeType,
              size: file.size,
              downloadUrl,
            })),
        ];
      }),
    );

    return { fileDownloads, missingFileReferences };
  }

  private isFileInAllowedFileFolders({
    file,
    allowedFileFolders,
  }: {
    file: Pick<FileEntity, 'path'>;
    allowedFileFolders: FileFolder[];
  }): boolean {
    const [fileFolder] = file.path.split('/');

    return allowedFileFolders.some(
      (allowedFileFolder) => allowedFileFolder === fileFolder,
    );
  }

  async getFileBySignedUrl({
    fileUrl,
    workspaceId,
  }: {
    fileUrl: string;
    workspaceId: string;
  }): Promise<FileEntity | null> {
    const signedFile = await this.fileUrlService.resolveSignedFileUrl({
      fileUrl,
      workspaceId,
    });

    return isDefined(signedFile)
      ? this.getFileById({
          fileId: signedFile.fileId,
          workspaceId,
          allowedFileFolders: [signedFile.fileFolder],
        })
      : null;
  }

  async getFileStreamById({
    fileId,
    workspaceId,
    allowedFileFolders = [FileFolder.Workflow],
  }: {
    fileId: string;
    workspaceId: string;
    allowedFileFolders?: FileFolder[];
  }): Promise<{ stream: Readable; mimeType: string } | null> {
    const file = await this.getFileById({
      fileId,
      workspaceId,
      allowedFileFolders,
    });

    return isDefined(file) ? this.getFileStream({ file, workspaceId }) : null;
  }

  async getFileStream({
    file,
    workspaceId,
  }: {
    file: FileEntity;
    workspaceId: string;
  }): Promise<{ stream: Readable; mimeType: string } | null> {
    const [fileFolder] = file.path.split('/');

    if (file.status === FILE_STATUS.REMOTE) {
      return this.fileRemoteContentService.openRemoteContent({
        file,
        workspaceId,
      });
    }

    const application = await this.applicationRepository.findOne(workspaceId, {
      where: {
        id: file.applicationId,
      },
    });

    if (application === null) {
      this.logger.warn(
        `File ${file.id} references missing application ${file.applicationId} in workspace ${workspaceId}`,
      );

      return null;
    }

    try {
      const stream = await this.fileStorageService.readFile({
        resourcePath: removeFileFolderFromFileEntityPath(file.path),
        fileFolder: fileFolder as FileFolder,
        applicationUniversalIdentifier: application.universalIdentifier,
        workspaceId,
      });

      return {
        stream,
        mimeType: file.mimeType,
      };
    } catch (error) {
      if (
        error instanceof FileStorageException &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }

  async getFilePresignedUrlOrStreamById(params: {
    fileId: string;
    workspaceId: string;
    fileFolder: FileFolder;
    rangeHeader?: string;
  }): Promise<FileResponse | null> {
    if (!isDefined(params.fileId)) {
      return null;
    }

    const file = await this.fileRepository.findOne(params.workspaceId, {
      where: {
        id: params.fileId,
        path: Like(`${params.fileFolder}/%`),
        status: In([FILE_STATUS.UPLOADED, FILE_STATUS.REMOTE]),
      },
    });

    if (file === null) {
      return null;
    }

    if (file.status === FILE_STATUS.REMOTE) {
      const remoteContent =
        await this.fileRemoteContentService.openRemoteContent({
          file,
          workspaceId: params.workspaceId,
        });

      return isDefined(remoteContent)
        ? { type: 'stream', ...remoteContent }
        : null;
    }

    const application = await this.applicationRepository.findOne(
      params.workspaceId,
      {
        where: {
          id: file.applicationId,
        },
      },
    );

    if (application === null) {
      this.logger.warn(
        `File ${file.id} references missing application ${file.applicationId} in workspace ${params.workspaceId}`,
      );

      return null;
    }

    return this.getFilePresignedUrlOrStream({
      resourcePath: removeFileFolderFromFileEntityPath(file.path),
      fileFolder: params.fileFolder,
      applicationUniversalIdentifier: application.universalIdentifier,
      workspaceId: params.workspaceId,
      mimeType: file.mimeType,
      fileSizeInBytes: Number(file.size),
      rangeHeader: params.rangeHeader,
    });
  }

  private async getFilePresignedUrlOrStream({
    resourcePath,
    fileFolder,
    applicationUniversalIdentifier,
    workspaceId,
    mimeType,
    fileSizeInBytes,
    rangeHeader,
  }: {
    resourcePath: string;
    fileFolder: FileFolder;
    applicationUniversalIdentifier: string;
    workspaceId: string;
    mimeType: string;
    fileSizeInBytes?: number;
    rangeHeader?: string;
  }): Promise<FileResponse | null> {
    const resourceIdentifier = {
      resourcePath,
      fileFolder,
      applicationUniversalIdentifier,
      workspaceId,
    };

    const presignedUrl = await this.fileStorageService.getPresignedUrl({
      ...resourceIdentifier,
      expiresInSeconds: this.twentyConfigService.get(
        'STORAGE_S3_PRESIGNED_URL_EXPIRES_IN',
      ),
      responseContentType: mimeType,
      responseContentDisposition: getContentDisposition(mimeType),
      responseCacheControl:
        fileFolderConfigs[fileFolder].cacheControl ?? undefined,
    });

    if (isDefined(presignedUrl)) {
      // Presigned downloads bypass the server, so no nosniff; the response-* overrides pin the sniffed type and disposition.
      return { type: 'redirect', presignedUrl };
    }

    try {
      if (isDefined(fileSizeInBytes)) {
        const resolvedByteRange = resolveByteRange({
          rangeHeader,
          fileSizeInBytes,
        });

        if (resolvedByteRange.type === 'unsatisfiable') {
          throw new FileException(
            'Requested range not satisfiable',
            FileExceptionCode.RANGE_NOT_SATISFIABLE,
            { fileSizeInBytes },
          );
        }

        if (resolvedByteRange.type === 'partial') {
          const stream = await this.fileStorageService.readFile({
            ...resourceIdentifier,
            byteRange: resolvedByteRange.byteRange,
          });

          return {
            type: 'stream',
            stream,
            mimeType,
            contentRange: { ...resolvedByteRange.byteRange, fileSizeInBytes },
          };
        }
      }

      const stream = await this.fileStorageService.readFile(resourceIdentifier);

      return { type: 'stream', stream, mimeType };
    } catch (error) {
      if (
        error instanceof FileStorageException &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }

  async getFileContentById({
    fileId,
    workspaceId,
    fileFolder,
    maxSizeInBytes,
  }: {
    fileId: string;
    workspaceId: string;
    fileFolder: FileFolder;
    maxSizeInBytes?: number;
  }): Promise<{ buffer: Buffer; mimeType: string } | null> {
    if (!isDefined(fileId)) {
      return null;
    }

    const file = await this.fileRepository.findOne(workspaceId, {
      where: {
        id: fileId,
        path: Like(`${fileFolder}/%`),
        status: FILE_STATUS.UPLOADED,
      },
    });

    if (file === null) {
      return null;
    }

    if (isDefined(maxSizeInBytes) && file.size > maxSizeInBytes) {
      throw new FileException(
        `File ${file.id} is larger than ${maxSizeInBytes} bytes`,
        FileExceptionCode.FILE_TOO_LARGE,
      );
    }

    const application = await this.applicationRepository.findOne(workspaceId, {
      where: {
        id: file.applicationId,
      },
    });

    if (application === null) {
      this.logger.warn(
        `File ${file.id} references missing application ${file.applicationId} in workspace ${workspaceId}`,
      );

      return null;
    }

    try {
      const stream = await this.fileStorageService.readFile({
        resourcePath: removeFileFolderFromFileEntityPath(file.path),
        fileFolder,
        applicationUniversalIdentifier: application.universalIdentifier,
        workspaceId,
      });

      const buffer = await streamToBuffer(stream);

      return {
        buffer,
        mimeType: file.mimeType,
      };
    } catch (error) {
      if (
        error instanceof FileStorageException &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }

  async deleteWorkspaceFolder(workspaceId: string) {
    const isWorkspaceFolderFound =
      await this.fileStorageService.checkIfWorkspaceFolderExists(workspaceId);

    if (!isWorkspaceFolderFound) {
      return;
    }

    return await this.fileStorageService.deleteWorkspaceFolder(workspaceId);
  }
}
