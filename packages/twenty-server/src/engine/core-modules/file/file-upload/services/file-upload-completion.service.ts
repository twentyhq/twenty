import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { Readable } from 'stream';
import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type FileStorageMetadata } from 'src/engine/core-modules/file-storage/types/file-storage-metadata.type';
import { FileDTO } from 'src/engine/core-modules/file/dtos/file.dto';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FILE_CONTENT_SNIFF_BYTE_COUNT } from 'src/engine/core-modules/file/file-upload/constants/file-content-sniff.constant';
import { MAX_SANITIZABLE_SVG_BYTES } from 'src/engine/core-modules/file/file-upload/constants/max-sanitizable-svg-size.constant';
import {
  FileUploadException,
  FileUploadExceptionCode,
} from 'src/engine/core-modules/file/file-upload/file-upload.exception';
import { type BatchFileResult } from 'src/engine/core-modules/file/file-upload/types/batch-file-result.type';
import { buildPendingUploadResourcePath } from 'src/engine/core-modules/file/file-upload/utils/build-pending-upload-resource-path.util';
import { buildSvgTooLargeException } from 'src/engine/core-modules/file/file-upload/utils/build-svg-too-large-exception.util';
import { toBatchErrorMessage } from 'src/engine/core-modules/file/file-upload/utils/to-batch-error-message.util';
import {
  ANY_MIME_TYPE,
  fileFolderConfigs,
} from 'src/engine/core-modules/file/interfaces/file-folder.interface';
import { extractFileInfoOrThrow } from 'src/engine/core-modules/file/utils/extract-file-info-or-throw.utils';
import { removeFileFolderFromFileEntityPath } from 'src/engine/core-modules/file/utils/remove-file-folder-from-file-entity-path.util';
import { sanitizeFile } from 'src/engine/core-modules/file/utils/sanitize-file.util';
import { StreamSizeExceededError } from 'src/utils/stream-size-exceeded-error';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

export type BatchCompleteUploadRequest = {
  workspaceId: string;
  applicationUniversalIdentifier: string;
  file: FileEntity;
};

export type FileUploadStorageLocation = {
  fileFolder: FileFolder;
  applicationUniversalIdentifier: string;
  workspaceId: string;
  resourcePath: string;
};

type CompletedUploadedFile = FileDTO & Pick<FileEntity, 'mimeType'>;

@Injectable()
export class FileUploadCompletionService {
  private readonly logger = new Logger(FileUploadCompletionService.name);

  constructor(private readonly fileStorageService: FileStorageService) {}

  async completeUploadsBatch(
    requests: BatchCompleteUploadRequest[],
  ): Promise<BatchFileResult<FileDTO>[]> {
    return Promise.all(
      requests.map(async (request) => {
        try {
          const value = await this.completeUploadedFile({
            workspaceId: request.workspaceId,
            file: request.file,
            storageLocation: this.getApplicationFileStorageLocation(request),
            shouldStoreContentSha256: true,
          });

          return { success: true as const, value };
        } catch (error) {
          return { success: false as const, error: toBatchErrorMessage(error) };
        }
      }),
    );
  }

  async completeUploadedFile({
    workspaceId,
    file,
    storageLocation,
    shouldStoreContentSha256,
  }: {
    workspaceId: string;
    file: FileEntity;
    storageLocation: FileUploadStorageLocation;
    shouldStoreContentSha256?: boolean;
  }): Promise<CompletedUploadedFile> {
    const pendingLocation: FileUploadStorageLocation = {
      ...storageLocation,
      resourcePath: buildPendingUploadResourcePath({
        fileId: file.id,
        resourcePath: storageLocation.resourcePath,
      }),
    };

    // Never fall back to the final path: a previous upload's object there would complete an upload that sent nothing.
    const metadata =
      await this.fileStorageService.getFileMetadata(pendingLocation);

    if (!isDefined(metadata)) {
      throw new FileUploadException(
        `File "${file.path}" has not been uploaded to storage yet.`,
        FileUploadExceptionCode.FILE_NOT_UPLOADED,
        {
          userFriendlyMessage: msg`The file has not been uploaded yet. Please upload it before confirming.`,
        },
      );
    }

    const declaredSize = Number(file.size);

    if (metadata.size !== declaredSize) {
      throw new FileUploadException(
        `File "${file.path}" has ${metadata.size} bytes in storage but ${declaredSize} were declared.`,
        FileUploadExceptionCode.FILE_SIZE_MISMATCH,
        {
          userFriendlyMessage: msg`The uploaded file does not match the declared size. Please retry the upload.`,
        },
      );
    }

    const mimeType = await this.detectUploadedMimeTypeOrThrow({
      ...pendingLocation,
      filename: file.path,
    });

    this.assertMimeTypeAllowedForFolder(pendingLocation.fileFolder, mimeType);

    const { size, checksum } = await this.sanitizeUploadedFileIfNeeded({
      storageLocation: pendingLocation,
      mimeType,
      metadata,
    });

    // Hashed before taking the write lock. Without a storage checksum nothing ties the promoted bytes to the hashed ones.
    const contentSha256 =
      shouldStoreContentSha256 && isDefined(checksum)
        ? await this.fileStorageService.computeContentSha256OrNull(
            pendingLocation,
          )
        : null;

    const { affected } = await this.fileStorageService.promotePendingFile({
      workspaceId,
      file,
      from: pendingLocation,
      to: storageLocation,
      ifMatchChecksum: checksum,
      size,
      mimeType,
      contentSha256,
    });

    // Losing the row means the cleanup cron reaped it; leak the promoted object rather than risk deleting a later upload.
    if (affected === 0) {
      this.logger.warn(
        `File ${file.id} was reaped while completing; the object promoted to "${file.path}" may be orphaned`,
      );

      throw new FileUploadException(
        `File ${file.id} was reaped while its upload was being completed`,
        FileUploadExceptionCode.FILE_NOT_FOUND,
        {
          userFriendlyMessage: msg`This upload expired before it was confirmed. Please upload the file again.`,
        },
      );
    }

    return {
      id: file.id,
      path: file.path,
      size,
      createdAt: file.createdAt,
      mimeType,
    };
  }

  private getApplicationFileStorageLocation({
    workspaceId,
    applicationUniversalIdentifier,
    file,
  }: BatchCompleteUploadRequest): FileUploadStorageLocation {
    const [fileFolder] = file.path.split('/');

    return {
      fileFolder: fileFolder as FileFolder,
      applicationUniversalIdentifier,
      workspaceId,
      resourcePath: removeFileFolderFromFileEntityPath(file.path),
    };
  }

  private async detectUploadedMimeTypeOrThrow({
    fileFolder,
    applicationUniversalIdentifier,
    workspaceId,
    resourcePath,
    filename,
  }: FileUploadStorageLocation & { filename: string }): Promise<string> {
    const prefix = await this.fileStorageService.readFilePrefix({
      fileFolder,
      applicationUniversalIdentifier,
      workspaceId,
      resourcePath,
      byteCount: FILE_CONTENT_SNIFF_BYTE_COUNT,
    });

    const { mimeType } = await extractFileInfoOrThrow({
      file: prefix,
      filename,
    });

    return mimeType;
  }

  private assertMimeTypeAllowedForFolder(
    fileFolder: FileFolder,
    mimeType: string,
  ): void {
    const { allowedMimeTypes } = fileFolderConfigs[fileFolder];

    if (
      allowedMimeTypes === ANY_MIME_TYPE ||
      allowedMimeTypes.includes(mimeType)
    ) {
      return;
    }

    throw new FileUploadException(
      `MIME type ${mimeType} is not allowed in file folder ${fileFolder}`,
      FileUploadExceptionCode.BAD_REQUEST,
      {
        userFriendlyMessage: msg`This file format is not supported.`,
      },
    );
  }

  private async sanitizeUploadedFileIfNeeded({
    storageLocation,
    mimeType,
    metadata,
  }: {
    storageLocation: FileUploadStorageLocation;
    mimeType: string;
    metadata: FileStorageMetadata;
  }): Promise<FileStorageMetadata> {
    const { size } = metadata;

    if (mimeType !== 'image/svg+xml') {
      return metadata;
    }

    if (size > MAX_SANITIZABLE_SVG_BYTES) {
      throw buildSvgTooLargeException(
        `storage reports ${size} bytes, above the ${MAX_SANITIZABLE_SVG_BYTES} byte limit`,
      );
    }

    const stream = await this.fileStorageService.readFile(storageLocation);

    let file: Buffer;

    try {
      file = await streamToBuffer(stream, MAX_SANITIZABLE_SVG_BYTES);
    } catch (error) {
      if (error instanceof StreamSizeExceededError) {
        // Storage understated `size`, so quoting it would contradict this failure.
        throw buildSvgTooLargeException(
          `content exceeds the ${MAX_SANITIZABLE_SVG_BYTES} byte limit`,
        );
      }

      throw error;
    }

    const sanitizedFile = sanitizeFile({
      file,
      ext: 'svg',
      mimeType,
    });

    const sanitizedBuffer = Buffer.isBuffer(sanitizedFile)
      ? sanitizedFile
      : Buffer.from(sanitizedFile);

    await this.fileStorageService.writeFileStream({
      ...storageLocation,
      stream: Readable.from(sanitizedBuffer),
      mimeType,
    });

    // Sanitizing rewrites the object, so the checksum read before no longer matches.
    const sanitizedMetadata =
      await this.fileStorageService.getFileMetadata(storageLocation);

    // A missing identity would silently downgrade the promoting copy to an unconditional one.
    if (
      !isDefined(sanitizedMetadata) ||
      (isDefined(metadata.checksum) && !isDefined(sanitizedMetadata.checksum))
    ) {
      throw new FileUploadException(
        `Could not read back the sanitized SVG at "${storageLocation.resourcePath}"`,
        FileUploadExceptionCode.STORAGE_INCONSISTENT,
        {
          userFriendlyMessage: msg`File storage did not confirm the processed file. Please retry.`,
        },
      );
    }

    return {
      size: sanitizedBuffer.length,
      checksum: sanitizedMetadata.checksum,
    };
  }
}
