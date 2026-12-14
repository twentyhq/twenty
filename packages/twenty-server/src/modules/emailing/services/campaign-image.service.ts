import { Injectable } from '@nestjs/common';

import { extname } from 'path';

import { EMAIL_IMAGE_MIME_TYPES } from 'twenty-shared/constants';
import { FileFolder } from 'twenty-shared/types';
import {
  type EmailDocument,
  type EmailDocumentNode,
  isDefined,
  isHttpUrl,
} from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { fileFolderConfigs } from 'src/engine/core-modules/file/interfaces/file-folder.interface';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { removeFileFolderFromFileEntityPath } from 'src/engine/core-modules/file/utils/remove-file-folder-from-file-entity-path.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type CampaignImage } from 'src/modules/emailing/types/campaign-image.type';
import { transformCampaignImages } from 'src/modules/emailing/utils/transform-campaign-images.util';

const CAMPAIGN_IMAGE_SOURCE_FOLDERS = [
  FileFolder.EmailImage,
  FileFolder.AgentChat,
  FileFolder.FilesField,
] as const;

@Injectable()
export class CampaignImageService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly fileService: FileService,
    private readonly fileStorageService: FileStorageService,
    private readonly fileUrlService: FileUrlService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async storeImagesOrThrow({
    document,
    workspaceId,
  }: {
    document: EmailDocument;
    workspaceId: string;
  }): Promise<EmailDocument> {
    const nodes = document.content ?? [];
    const images = this.collectImages(nodes);
    const fileIdByImageReference = await this.findFileIdByImageReferenceOrThrow(
      { images, workspaceId },
    );

    if (fileIdByImageReference.size === 0) {
      return document;
    }

    const storedImageByFileId = await this.storeFilesOrThrow({
      fileIds: [...new Set(fileIdByImageReference.values())],
      fileIdsWithoutSignedUrl: images
        .map(({ fileId }) => fileId)
        .filter(isDefined),
      workspaceId,
    });

    return {
      ...document,
      content: transformCampaignImages({
        nodes,
        transformImage: (image) => {
          const fileId = fileIdByImageReference.get(
            this.getImageReference(image),
          );
          const storedImage = isDefined(fileId)
            ? storedImageByFileId.get(fileId)
            : undefined;

          return storedImage ?? image;
        },
      }),
    };
  }

  private collectImages(nodes: EmailDocumentNode[]): CampaignImage[] {
    const images: CampaignImage[] = [];

    transformCampaignImages({
      nodes,
      transformImage: (image) => {
        images.push(image);

        return image;
      },
    });

    return images;
  }

  private getImageReference({ fileId, src }: CampaignImage): string {
    return fileId ?? src;
  }

  private async findFileIdByImageReferenceOrThrow({
    images,
    workspaceId,
  }: {
    images: CampaignImage[];
    workspaceId: string;
  }): Promise<Map<string, string>> {
    const fileIdByImageReference = new Map<string, string>();

    for (const image of images) {
      const fileId =
        image.fileId ??
        (await this.findFileIdBehindExpiringUrlOrThrow({
          src: image.src,
          workspaceId,
        }));

      if (isDefined(fileId)) {
        fileIdByImageReference.set(this.getImageReference(image), fileId);
      }
    }

    return fileIdByImageReference;
  }

  private async findFileIdBehindExpiringUrlOrThrow({
    src,
    workspaceId,
  }: {
    src: string;
    workspaceId: string;
  }): Promise<string | null> {
    if (src.includes('{{')) {
      return null;
    }

    const signedFile = await this.fileUrlService.resolveSignedFileUrl({
      fileUrl: src,
      workspaceId,
    });

    if (isDefined(signedFile)) {
      return fileFolderConfigs[signedFile.fileFolder].ignoreExpirationToken
        ? null
        : signedFile.fileId;
    }

    const isUnreadableTwentyFileUrl = src.startsWith(
      `${this.twentyConfigService.get('SERVER_URL')}/file/`,
    );

    if (!isHttpUrl(src) || isUnreadableTwentyFileUrl) {
      throw new EmailingDomainException(
        `Image "${src.slice(0, 200)}" cannot be loaded by recipients. Set fileId to an uploaded image file, or src to a public https URL. If you have neither, leave the image out and ask the user for it.`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    return null;
  }

  private async storeFilesOrThrow({
    fileIds,
    fileIdsWithoutSignedUrl,
    workspaceId,
  }: {
    fileIds: string[];
    fileIdsWithoutSignedUrl: string[];
    workspaceId: string;
  }): Promise<Map<string, CampaignImage>> {
    const files = await this.fileService.getFilesByIds({
      fileIds,
      workspaceId,
      allowedFileFolders: [...CAMPAIGN_IMAGE_SOURCE_FOLDERS],
    });
    const recordFileIdsWithoutSignedUrl = files
      .filter(
        ({ id, path }) =>
          path.startsWith(`${FileFolder.FilesField}/`) &&
          fileIdsWithoutSignedUrl.includes(id),
      )
      .map(({ id }) => id);

    if (recordFileIdsWithoutSignedUrl.length > 0) {
      throw new EmailingDomainException(
        `These files belong to records: ${recordFileIdsWithoutSignedUrl.join(', ')}. Read the record, then set src to the url of the file and leave fileId out.`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    const imageFiles = files.filter(
      ({ status, mimeType }) =>
        status === FILE_STATUS.UPLOADED &&
        EMAIL_IMAGE_MIME_TYPES.some(
          (emailImageMimeType) => emailImageMimeType === mimeType,
        ),
    );
    const imageFileIds = new Set(imageFiles.map(({ id }) => id));
    const unusableFileIds = fileIds.filter((id) => !imageFileIds.has(id));

    if (unusableFileIds.length > 0) {
      throw new EmailingDomainException(
        `These image files were not found, are not fully uploaded, or are not png, jpeg, gif or webp: ${unusableFileIds.join(', ')}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      );
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const storedImages = await Promise.all(
      imageFiles.map(async (file): Promise<[string, CampaignImage]> => {
        const fileId = await this.storeFile({
          file,
          targetApplication: workspaceCustomFlatApplication,
          workspaceId,
        });
        const src = await this.fileUrlService.signFileByIdUrl({
          fileId,
          workspaceId,
          fileFolder: FileFolder.EmailImage,
        });

        return [file.id, { fileId, src }];
      }),
    );

    return new Map(storedImages);
  }

  private async storeFile({
    file,
    targetApplication,
    workspaceId,
  }: {
    file: FileEntity;
    targetApplication: FlatApplication;
    workspaceId: string;
  }): Promise<string> {
    const sourceFileFolder = CAMPAIGN_IMAGE_SOURCE_FOLDERS.find((fileFolder) =>
      file.path.startsWith(`${fileFolder}/`),
    );

    if (
      !isDefined(sourceFileFolder) ||
      sourceFileFolder === FileFolder.EmailImage
    ) {
      return file.id;
    }

    const sourceApplication =
      await this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId: file.applicationId,
        workspaceId,
      });

    const fileId = v4();

    await this.fileStorageService.copyFile({
      from: {
        workspaceId,
        applicationUniversalIdentifier: sourceApplication.universalIdentifier,
        fileFolder: sourceFileFolder,
        resourcePath: removeFileFolderFromFileEntityPath(file.path),
      },
      to: {
        workspaceId,
        applicationUniversalIdentifier: targetApplication.universalIdentifier,
        fileFolder: FileFolder.EmailImage,
        resourcePath: `${fileId}${extname(file.path)}`,
      },
      fileId,
      applicationId: targetApplication.id,
      mimeType: file.mimeType,
      size: file.size,
      settings: { isTemporaryFile: false, toDelete: false },
    });

    return fileId;
  }
}
