import { Injectable } from '@nestjs/common';

import { EMAIL_IMAGE_MIME_TYPES } from 'twenty-shared/constants';
import { FileFolder } from 'twenty-shared/types';
import { type EmailDocument, isDefined, isHttpUrl } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type CampaignImage } from 'src/modules/emailing/types/campaign-image.type';
import { transformCampaignImages } from 'src/modules/emailing/utils/transform-campaign-images.util';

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
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    return {
      ...document,
      content: await transformCampaignImages({
        nodes: document.content ?? [],
        transformImage: (image) =>
          this.storeImageOrThrow({
            image,
            applicationId: workspaceCustomFlatApplication.id,
            workspaceId,
          }),
      }),
    };
  }

  private async storeImageOrThrow({
    image,
    applicationId,
    workspaceId,
  }: {
    image: CampaignImage;
    applicationId: string;
    workspaceId: string;
  }): Promise<CampaignImage> {
    const { fileId, src } = image;
    const file = isDefined(fileId)
      ? await this.fileService.getFileById({
          fileId,
          workspaceId,
          allowedFileFolders: [FileFolder.EmailImage, FileFolder.AgentChat],
        })
      : await this.fileService.getFileBySignedUrl({
          fileUrl: src,
          workspaceId,
        });

    if (isDefined(file) && this.isUploadedEmailImage(file)) {
      const storedFile = file.path.startsWith(`${FileFolder.EmailImage}/`)
        ? file
        : await this.fileStorageService.copyFileToFolder({
            file,
            workspaceId,
            to: { fileFolder: FileFolder.EmailImage, applicationId },
            settings: { isTemporaryFile: false, toDelete: false },
          });

      return {
        fileId: storedFile.id,
        src: await this.fileUrlService.signFileByIdUrl({
          fileId: storedFile.id,
          workspaceId,
          fileFolder: FileFolder.EmailImage,
        }),
      };
    }

    if (!isDefined(fileId) && this.isExternalUrl(src)) {
      return image;
    }

    throw new EmailingDomainException(
      `Image "${fileId ?? src.slice(0, 200)}" cannot be loaded by recipients. Set fileId to an uploaded png, jpeg, gif or webp file, or src to a public https URL. For a file on a record, leave fileId out and set src to the url of the file. If you have none of these, leave the image out and ask the user for it.`,
      EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
    );
  }

  private isUploadedEmailImage({
    status,
    mimeType,
  }: Pick<FileEntity, 'status' | 'mimeType'>): boolean {
    return (
      status === FILE_STATUS.UPLOADED &&
      EMAIL_IMAGE_MIME_TYPES.some(
        (emailImageMimeType) => emailImageMimeType === mimeType,
      )
    );
  }

  private isExternalUrl(src: string): boolean {
    const twentyFileUrlPrefix = `${this.twentyConfigService.get('SERVER_URL')}/file/`;

    return (
      src.includes('{{') ||
      (isHttpUrl(src) && !src.startsWith(twentyFileUrlPrefix))
    );
  }
}
