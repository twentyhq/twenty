import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type gmail_v1, google, type people_v1 } from 'googleapis';
import MailComposer from 'nodemailer/lib/mail-composer';
import { isDefined } from 'twenty-shared/utils';

import { type CampaignOutboundDriver } from 'src/modules/messaging/message-outbound-manager/interfaces/campaign-outbound-driver.interface';
import { type MessageOutboundDriver } from 'src/modules/messaging/message-outbound-manager/interfaces/message-outbound-driver.interface';

import { type EmailingDomainSendEmailBatchResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-result.type';
import { RecipientLinksService } from 'src/engine/core-modules/emailing-domain/services/recipient-links.service';
import { UnsubscribeContentService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-content.service';
import { applyReplacementTags } from 'src/engine/core-modules/emailing-domain/utils/apply-replacement-tags.util';
import { GoogleOAuth2ClientProvider } from 'src/modules/connected-account/oauth2-client-manager/drivers/google/google-oauth2-client.provider';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getPropertyFromHeaders } from 'src/modules/messaging/message-import-manager/drivers/gmail/utils/get-property-from-headers.util';
import { type CampaignBatch } from 'src/modules/messaging/message-outbound-manager/types/campaign-batch.type';
import { type SendMessageInput } from 'src/modules/messaging/message-outbound-manager/types/send-message-input.type';
import { type SendMessageResult } from 'src/modules/messaging/message-outbound-manager/types/send-message-result.type';
import { extractMessageIdFromBuffer } from 'src/modules/messaging/message-outbound-manager/utils/extract-message-id-from-buffer.util';
import { formatMessageFromHeader } from 'src/modules/messaging/message-outbound-manager/utils/format-message-from-header.util';
import { getConnectedAccountSendableHandleOrThrow } from 'src/modules/messaging/message-outbound-manager/utils/get-connected-account-sendable-handle-or-throw.util';
import { toMailComposerOptions } from 'src/modules/messaging/message-outbound-manager/utils/to-mail-composer-options.util';

@Injectable()
export class GmailMessageOutboundService
  implements MessageOutboundDriver, CampaignOutboundDriver
{
  private readonly logger = new Logger(GmailMessageOutboundService.name);

  constructor(
    private readonly googleOAuth2ClientProvider: GoogleOAuth2ClientProvider,
    private readonly recipientLinksService: RecipientLinksService,
    private readonly unsubscribeContentService: UnsubscribeContentService,
  ) {}

  async sendMessage(
    sendMessageInput: SendMessageInput,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<SendMessageResult> {
    const { gmailClient, encodedMessage, messageBuffer } =
      await this.composeGmailMessage(connectedAccount, sendMessageInput);

    const { data } = await gmailClient.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedMessage,
        ...(isNonEmptyString(sendMessageInput.threadExternalId)
          ? { threadId: sendMessageInput.threadExternalId }
          : {}),
      },
    });

    const gmailAssignedHeaderMessageId =
      await this.getGmailAssignedHeaderMessageId(gmailClient, data.id);

    return {
      headerMessageId:
        gmailAssignedHeaderMessageId ??
        extractMessageIdFromBuffer(messageBuffer),
      messageExternalId: data.id ?? undefined,
      threadExternalId: data.threadId ?? undefined,
    };
  }

  private async getGmailAssignedHeaderMessageId(
    gmailClient: gmail_v1.Gmail,
    messageExternalId: string | null | undefined,
  ) {
    if (!isNonEmptyString(messageExternalId)) {
      return;
    }

    return gmailClient.users.messages
      .get({
        userId: 'me',
        id: messageExternalId,
        format: 'metadata',
        metadataHeaders: ['Message-ID'],
      })
      .then(({ data }) => getPropertyFromHeaders(data, 'Message-ID'))
      .catch((error) =>
        this.logger.warn(
          `Failed to read Gmail Message-ID for sent message ${messageExternalId}: ${error}`,
        ),
      );
  }

  async sendCampaignBatch(
    campaignBatch: CampaignBatch,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<EmailingDomainSendEmailBatchResult> {
    const { workspaceId, handle } = connectedAccount;

    const unsubscribeBaseUrl = await this.recipientLinksService.getBaseUrl({
      workspaceId,
      fromAddress: handle,
    });

    const { template, recipients } = this.unsubscribeContentService.addToBatch(
      { ...campaignBatch, workspaceId, sendKind: 'MARKETING' },
      unsubscribeBaseUrl,
    );

    const entries: EmailingDomainSendEmailBatchResult['entries'] = [];

    for (const [recipientIndex, recipient] of recipients.entries()) {
      const { email, replacements, headers } = recipient;

      try {
        const sendResult = await this.sendMessage(
          {
            to: email,
            subject: applyReplacementTags(template.subject, replacements),
            body: applyReplacementTags(template.text, replacements),
            html: applyReplacementTags(template.html ?? '', replacements),
            headers,
          },
          connectedAccount,
        );

        entries.push({
          recipientIndex,
          messageId: sendResult.messageExternalId ?? sendResult.headerMessageId,
          headerMessageId: sendResult.headerMessageId,
          threadExternalId: sendResult.threadExternalId,
          errorMessage: null,
        });
      } catch (error) {
        this.logger.warn(
          `Failed to send campaign email from connected account ${connectedAccount.id}: ${error}`,
        );

        entries.push({
          recipientIndex,
          messageId: null,
          headerMessageId: null,
          errorMessage: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return { entries };
  }

  async createDraft(
    sendMessageInput: SendMessageInput,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<void> {
    const { gmailClient, encodedMessage } = await this.composeGmailMessage(
      connectedAccount,
      sendMessageInput,
    );

    await gmailClient.users.drafts.create({
      userId: 'me',
      requestBody: {
        message: {
          raw: encodedMessage,
          ...(isNonEmptyString(sendMessageInput.threadExternalId)
            ? { threadId: sendMessageInput.threadExternalId }
            : {}),
        },
      },
    });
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
      await this.deleteDraftByMessageId(connectedAccount, draftExternalId);
    } catch (error) {
      this.logger.warn(
        `Failed to delete Gmail draft for message ${draftExternalId} after send: ${error}`,
      );
    }

    return sendResult;
  }

  private async deleteDraftByMessageId(
    connectedAccount: ConnectedAccountEntity,
    messageId: string,
  ): Promise<void> {
    const oAuth2Client = await this.googleOAuth2ClientProvider.getClient(
      connectedAccount.id,
    );

    const gmailClient = google.gmail({ version: 'v1', auth: oAuth2Client });

    const draftId = await this.findDraftIdByMessageId(gmailClient, messageId);

    if (isDefined(draftId)) {
      await gmailClient.users.drafts.delete({ userId: 'me', id: draftId });

      return;
    }

    this.logger.warn(
      `No Gmail draft found for message ${messageId}; skipping delete`,
    );
  }

  private async findDraftIdByMessageId(
    gmailClient: gmail_v1.Gmail,
    messageId: string,
  ): Promise<string | undefined> {
    let pageToken: string | undefined = undefined;

    do {
      const { data }: { data: gmail_v1.Schema$ListDraftsResponse } =
        await gmailClient.users.drafts.list({
          userId: 'me',
          maxResults: 500,
          pageToken,
        });

      const draft = (data.drafts ?? []).find(
        (currentDraft) => currentDraft.message?.id === messageId,
      );

      if (isDefined(draft?.id)) {
        return draft.id;
      }

      pageToken = data.nextPageToken ?? undefined;
    } while (isDefined(pageToken));

    return undefined;
  }

  private async composeGmailMessage(
    connectedAccount: ConnectedAccountEntity,
    sendMessageInput: SendMessageInput,
  ): Promise<{
    gmailClient: gmail_v1.Gmail;
    encodedMessage: string;
    messageBuffer: Buffer;
  }> {
    const oAuth2Client = await this.googleOAuth2ClientProvider.getClient(
      connectedAccount.id,
    );

    const gmailClient = google.gmail({
      version: 'v1',
      auth: oAuth2Client,
    });

    const peopleClient = google.people({
      version: 'v1',
      auth: oAuth2Client,
    });

    const fromEmail = isNonEmptyString(sendMessageInput.fromHandle)
      ? getConnectedAccountSendableHandleOrThrow({
          connectedAccount,
          requestedFromHandle: sendMessageInput.fromHandle,
        })
      : connectedAccount.handle;

    const fromName = await this.getFromName({
      gmailClient,
      peopleClient,
      fromEmail,
    });

    const from = formatMessageFromHeader({
      fromEmail,
      fromName,
    });

    const mail = new MailComposer(
      toMailComposerOptions(from, sendMessageInput),
    );

    const compiledMessage = mail.compile();

    compiledMessage.keepBcc = true;

    const messageBuffer = await compiledMessage.build();
    const encodedMessage = Buffer.from(messageBuffer).toString('base64url');

    return { gmailClient, encodedMessage, messageBuffer };
  }

  private async getFromName({
    gmailClient,
    peopleClient,
    fromEmail,
  }: {
    gmailClient: gmail_v1.Gmail;
    peopleClient: people_v1.People;
    fromEmail: string;
  }): Promise<string | undefined> {
    const { data: sendAsData } = await gmailClient.users.settings.sendAs.list({
      userId: 'me',
    });

    const sendAsDisplayName = sendAsData.sendAs?.find(
      (sendAs) => sendAs.sendAsEmail?.toLowerCase() === fromEmail.toLowerCase(),
    )?.displayName;

    if (isNonEmptyString(sendAsDisplayName)) {
      return sendAsDisplayName;
    }

    const { data: peopleData } = await peopleClient.people.get({
      resourceName: 'people/me',
      personFields: 'names',
    });

    return peopleData?.names?.[0]?.displayName ?? undefined;
  }
}
