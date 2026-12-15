import { Injectable, Logger } from '@nestjs/common';

import { type SendAppMessageAttachment } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FileFolder } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FilesFieldService } from 'src/engine/core-modules/file/files-field/services/files-field.service';
import { type AppMessageAttachmentInput } from 'src/engine/metadata-modules/message-channel/dtos/ingest-app-messages.input';
import { type SendAppChannelMessageAttachmentInput } from 'src/engine/metadata-modules/message-channel/dtos/send-app-channel-message.input';
import {
  MessageChannelException,
  MessageChannelExceptionCode,
} from 'src/engine/metadata-modules/message-channel/message-channel.exception';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type AttachmentWorkspaceEntity } from 'src/modules/attachment/standard-objects/attachment.workspace-entity';
import { type MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';

@Injectable()
export class ApplicationMessageSendAttachmentsService {
  private readonly logger = new Logger(
    ApplicationMessageSendAttachmentsService.name,
  );

  constructor(
    private readonly fileService: FileService,
    private readonly filesFieldService: FilesFieldService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async buildAttachmentsToSendOrThrow({
    attachments,
    workspaceId,
  }: {
    attachments: SendAppChannelMessageAttachmentInput[];
    workspaceId: string;
  }): Promise<SendAppMessageAttachment[]> {
    if (!isNonEmptyArray(attachments)) {
      return [];
    }

    const attachmentIds = attachments.map(({ id }) => id);

    if (new Set(attachmentIds).size !== attachmentIds.length) {
      throw new MessageChannelException(
        'The same attachment file cannot be sent more than once in a message',
        MessageChannelExceptionCode.INVALID_MESSAGE_CHANNEL_INPUT,
      );
    }

    const { fileDownloads, missingFileReferences } =
      await this.fileService.buildSignedFileDownloads({
        fileReferences: attachments,
        workspaceId,
        allowedFileFolders: [FileFolder.EmailAttachment],
      });

    if (isNonEmptyArray(missingFileReferences)) {
      throw new MessageChannelException(
        `Attachment file(s) not found: ${missingFileReferences.map(({ name, id }) => `${name} (${id})`).join(', ')}`,
        MessageChannelExceptionCode.INVALID_MESSAGE_CHANNEL_INPUT,
      );
    }

    return fileDownloads;
  }

  async copyIntoAttachmentFileFieldOrThrow({
    attachments,
    workspaceId,
  }: {
    attachments: SendAppChannelMessageAttachmentInput[];
    workspaceId: string;
  }): Promise<AppMessageAttachmentInput[]> {
    const copyResults = await Promise.allSettled(
      attachments.map(async ({ id, name }) => {
        const copiedFile = await this.filesFieldService.copyFileIntoFilesField({
          fileId: id,
          workspaceId,
          fieldMetadataUniversalIdentifier:
            STANDARD_OBJECTS.attachment.fields.file.universalIdentifier,
          shouldAssertStorageStock: false,
        });

        return { fileId: copiedFile.id, label: name };
      }),
    );

    const copiedAttachments = copyResults.flatMap((copyResult) =>
      copyResult.status === 'fulfilled' ? [copyResult.value] : [],
    );

    const copyFailures = copyResults.flatMap((copyResult, index) =>
      copyResult.status === 'rejected'
        ? [`${attachments[index].name} (${copyResult.reason})`]
        : [],
    );

    if (isNonEmptyArray(copyFailures)) {
      await this.deleteCopiedFiles({
        fileIds: copiedAttachments.map(({ fileId }) => fileId),
        workspaceId,
      });

      throw new MessageChannelException(
        `Failed to store sent app message attachment(s) in workspace ${workspaceId}: ${copyFailures.join(', ')}`,
        MessageChannelExceptionCode.MESSAGE_ATTACHMENT_STORAGE_FAILED,
      );
    }

    return copiedAttachments;
  }

  async deleteUnreferencedCopies({
    copiedAttachments,
    workspaceId,
    messageChannelId,
    messageExternalId,
  }: {
    copiedAttachments: AppMessageAttachmentInput[];
    workspaceId: string;
    messageChannelId: string;
    messageExternalId: string;
  }): Promise<void> {
    if (copiedAttachments.length === 0) {
      return;
    }

    try {
      const copiedFileIds = copiedAttachments.map(({ fileId }) => fileId);

      const referencedFileIds = await this.findSentMessageAttachmentFileIds({
        workspaceId,
        messageChannelId,
        messageExternalId,
      });

      await this.deleteCopiedFiles({
        fileIds: copiedFileIds.filter(
          (fileId) => !referencedFileIds.has(fileId),
        ),
        workspaceId,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to clean up sent app message attachment copies in workspace ${workspaceId}: ${error}`,
      );
    }
  }

  // a rolled back ingestion can leave a copy claimed but unreferenced, so only attachment rows prove a copy is in use
  private async findSentMessageAttachmentFileIds({
    workspaceId,
    messageChannelId,
    messageExternalId,
  }: {
    workspaceId: string;
    messageChannelId: string;
    messageExternalId: string;
  }): Promise<Set<string>> {
    const attachments: Pick<AttachmentWorkspaceEntity, 'file'>[] =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () => {
          const association = await this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<MessageChannelMessageAssociationWorkspaceEntity>(
              'messageChannelMessageAssociation',
            )
            .findOne({
              where: { messageChannelId, messageExternalId },
              select: { messageId: true },
            });

          if (!isDefined(association)) {
            return [];
          }

          return this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<AttachmentWorkspaceEntity>(
              'attachment',
            )
            .find({
              where: { targetMessageId: association.messageId },
              select: { file: true },
            });
        },
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    return new Set(
      attachments.flatMap((attachment) =>
        (attachment.file ?? []).map(({ fileId }) => fileId),
      ),
    );
  }

  private async deleteCopiedFiles({
    fileIds,
    workspaceId,
  }: {
    fileIds: string[];
    workspaceId: string;
  }): Promise<void> {
    const deletionResults = await Promise.allSettled(
      fileIds.map((fileId) =>
        this.filesFieldService.deleteFilesFieldFile({ fileId, workspaceId }),
      ),
    );

    deletionResults.forEach((deletionResult, index) => {
      if (deletionResult.status === 'rejected') {
        this.logger.warn(
          `Failed to delete sent app message attachment copy ${fileIds[index]} in workspace ${workspaceId}: ${deletionResult.reason}`,
        );
      }
    });
  }
}
