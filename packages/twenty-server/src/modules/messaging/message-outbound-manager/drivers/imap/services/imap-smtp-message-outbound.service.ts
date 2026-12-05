import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import MailComposer from 'nodemailer/lib/mail-composer';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { type MessageOutboundDriver } from 'src/modules/messaging/message-outbound-manager/interfaces/message-outbound-driver.interface';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { ImapClientProvider } from 'src/modules/messaging/message-import-manager/drivers/imap/providers/imap-client.provider';
import { ImapFindDraftsFolderService } from 'src/modules/messaging/message-import-manager/drivers/imap/services/imap-find-drafts-folder.service';
import { getImapFolderPath } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/get-imap-folder-path.util';
import { isImapFlowError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/is-imap-flow-error.util';
import { parseMessageId } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/parse-message-id.util';
import { SmtpClientProvider } from 'src/modules/messaging/message-import-manager/drivers/smtp/providers/smtp-client.provider';
import { type SendMessageInput } from 'src/modules/messaging/message-outbound-manager/types/send-message-input.type';
import { type SendMessageResult } from 'src/modules/messaging/message-outbound-manager/types/send-message-result.type';
import { extractMessageIdFromBuffer } from 'src/modules/messaging/message-outbound-manager/utils/extract-message-id-from-buffer.util';
import { formatMessageFromHeader } from 'src/modules/messaging/message-outbound-manager/utils/format-message-from-header.util';
import { getConnectedAccountSendableHandleOrThrow } from 'src/modules/messaging/message-outbound-manager/utils/get-connected-account-sendable-handle-or-throw.util';
import { toMailComposerOptions } from 'src/modules/messaging/message-outbound-manager/utils/to-mail-composer-options.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class ImapSmtpMessageOutboundService implements MessageOutboundDriver {
  private readonly logger = new Logger(ImapSmtpMessageOutboundService.name);

  constructor(
    private readonly smtpClientProvider: SmtpClientProvider,
    private readonly imapClientProvider: ImapClientProvider,
    private readonly imapFindDraftsFolderService: ImapFindDraftsFolderService,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectWorkspaceScopedRepository(MessageFolderEntity)
    private readonly messageFolderRepository: WorkspaceScopedRepository<MessageFolderEntity>,
  ) {}

  async sendMessage(
    sendMessageInput: SendMessageInput,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<SendMessageResult> {
    const { handle, connectionParameters } = connectedAccount;

    const smtpClient = await this.smtpClientProvider.getClient(
      connectedAccount.id,
    );

    this.assertHandleIsDefined(handle);

    const from = formatMessageFromHeader({
      fromEmail: isNonEmptyString(sendMessageInput.fromHandle)
        ? getConnectedAccountSendableHandleOrThrow({
            connectedAccount,
            requestedFromHandle: sendMessageInput.fromHandle,
          })
        : handle,
      fromName: connectionParameters?.name,
    });

    const messageBuffer = await this.compileRawMessage(from, sendMessageInput);

    await smtpClient.sendMail({
      from,
      to: sendMessageInput.to,
      cc: sendMessageInput.cc,
      bcc: sendMessageInput.bcc,
      raw: messageBuffer,
    });

    if (isDefined(connectionParameters?.IMAP)) {
      // SMTP already accepted it: a failed Sent-folder copy must not report the
      // send as failed, or a retry would deliver it twice.
      await this.appendToSentFolder({
        connectedAccount,
        handle,
        messageBuffer,
      }).catch((error) =>
        this.logger.warn(
          `Sent message could not be copied to the Sent folder of connected account ${connectedAccount.id}: ${error.message}`,
        ),
      );
    }

    return {
      headerMessageId: extractMessageIdFromBuffer(messageBuffer),
    };
  }

  private async appendToSentFolder({
    connectedAccount,
    handle,
    messageBuffer,
  }: {
    connectedAccount: Pick<ConnectedAccountEntity, 'id' | 'workspaceId'>;
    handle: string;
    messageBuffer: Buffer;
  }): Promise<void> {
    const imapClient = await this.imapClientProvider.getClient(
      connectedAccount.id,
    );

    try {
      const messageChannel = await this.messageChannelRepository.findOne({
        where: {
          connectedAccountId: connectedAccount.id,
          handle: handle,
        },
      });

      let sentFolder: MessageFolderEntity | null = null;

      if (isDefined(messageChannel)) {
        sentFolder = await this.messageFolderRepository.findOne(
          connectedAccount.workspaceId,
          {
            where: {
              messageChannelId: messageChannel.id,
              isSentFolder: true,
            },
          },
        );
      }

      const sentFolderPath = getImapFolderPath(
        sentFolder?.externalId,
        imapClient,
      );

      if (isDefined(sentFolderPath)) {
        await imapClient.append(sentFolderPath, messageBuffer);
      }
    } finally {
      await this.imapClientProvider.closeClient(imapClient);
    }
  }

  async createDraft(
    sendMessageInput: SendMessageInput,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<void> {
    const { handle, connectionParameters } = connectedAccount;

    this.assertHandleIsDefined(handle);

    if (!isDefined(connectionParameters?.IMAP)) {
      throw new Error('IMAP connection is required to create drafts');
    }

    const from = formatMessageFromHeader({
      fromEmail: isNonEmptyString(sendMessageInput.fromHandle)
        ? getConnectedAccountSendableHandleOrThrow({
            connectedAccount,
            requestedFromHandle: sendMessageInput.fromHandle,
          })
        : handle,
      fromName: connectionParameters?.name,
    });

    const messageBuffer = await this.compileRawMessage(from, sendMessageInput);

    const imapClient = await this.imapClientProvider.getClient(
      connectedAccount.id,
    );

    try {
      const draftsFolder =
        await this.imapFindDraftsFolderService.findOrCreateDraftsFolder(
          imapClient,
        );

      if (!isDefined(draftsFolder)) {
        throw new Error('No drafts folder found and could not create one');
      }
      const DRAFT_FLAG = '\\Draft';

      await imapClient.append(draftsFolder.path, messageBuffer, [DRAFT_FLAG]);
    } catch (error) {
      if (isImapFlowError(error) && isNonEmptyString(error.responseText)) {
        throw new Error(`Failed to create draft: ${error.responseText}`);
      }

      throw error;
    } finally {
      await this.imapClientProvider.closeClient(imapClient);
    }
  }

  async sendDraft(
    draftExternalId: string,
    sendMessageInput: SendMessageInput,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<SendMessageResult> {
    const sendResult = await this.sendMessage(
      sendMessageInput,
      connectedAccount,
    );

    try {
      await this.deleteDraft(draftExternalId, connectedAccount);
    } catch (error) {
      this.logger.warn(
        `Failed to delete IMAP draft ${draftExternalId} after send: ${error}`,
      );
    }

    return sendResult;
  }

  async deleteDraft(
    externalId: string,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<void> {
    const parsedMessageId = parseMessageId(externalId);

    if (!isDefined(parsedMessageId)) {
      throw new Error(
        `Could not resolve IMAP drafts folder and uid from external id ${externalId}`,
      );
    }

    const imapClient = await this.imapClientProvider.getClient(
      connectedAccount.id,
    );

    try {
      const lock = await imapClient.getMailboxLock(parsedMessageId.folder);

      try {
        await imapClient.messageDelete(`${parsedMessageId.uid}`, { uid: true });
      } finally {
        lock.release();
      }
    } finally {
      await this.imapClientProvider.closeClient(imapClient);
    }
  }

  private async compileRawMessage(
    from: string,
    sendMessageInput: SendMessageInput,
  ): Promise<Buffer> {
    const mail = new MailComposer(
      toMailComposerOptions(from, sendMessageInput),
    );

    return mail.compile().build();
  }

  private assertHandleIsDefined(
    handle: string | null,
  ): asserts handle is string {
    if (!isDefined(handle)) {
      throw new Error('Handle is required');
    }
  }
}
