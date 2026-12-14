import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  EmailingDomainDriverException,
  EmailingDomainDriverExceptionCode,
} from 'src/engine/core-modules/emailing-domain/drivers/exceptions/emailing-domain-driver.exception';
import { type EmailingDomainEmailTemplate } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-email-template.type';
import { type EmailingDomainSendEmailBatchResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-result.type';
import { type EmailingDomainSendEmailResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-result.type';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { RecipientLinksService } from 'src/engine/core-modules/emailing-domain/services/recipient-links.service';
import { UnsubscribeContentService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-content.service';
import { applyReplacementTags } from 'src/engine/core-modules/emailing-domain/utils/apply-replacement-tags.util';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { MessageSuppressionService } from 'src/modules/emailing/services/message-suppression.service';
import { type CampaignBatch } from 'src/modules/emailing/types/campaign-batch.type';
import { MessagingMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/services/messaging-message-outbound.service';

@Injectable()
export class CampaignSenderService {
  private readonly logger = new Logger(CampaignSenderService.name);

  constructor(
    private readonly emailingDomainSenderService: EmailingDomainSenderService,
    private readonly messageSuppressionService: MessageSuppressionService,
    private readonly messagingMessageOutboundService: MessagingMessageOutboundService,
    private readonly recipientLinksService: RecipientLinksService,
    private readonly unsubscribeContentService: UnsubscribeContentService,
  ) {}

  async sendBatch({
    campaignBatch,
    connectedAccount,
  }: {
    campaignBatch: CampaignBatch;
    connectedAccount: ConnectedAccountEntity;
  }): Promise<EmailingDomainSendEmailBatchResult> {
    switch (connectedAccount.provider) {
      case ConnectedAccountProvider.EMAIL_GROUP:
        return this.emailingDomainSenderService.sendEmailBatch({
          ...campaignBatch,
          workspaceId: connectedAccount.workspaceId,
          sendKind: 'MARKETING',
          from: connectedAccount.handle,
        });
      case ConnectedAccountProvider.GOOGLE:
      case ConnectedAccountProvider.MICROSOFT:
      case ConnectedAccountProvider.IMAP_SMTP_CALDAV:
        return this.sendBatchFromMailbox({ campaignBatch, connectedAccount });
      default:
        throw new EmailingDomainDriverException(
          `Provider ${connectedAccount.provider} does not support sending campaigns`,
          EmailingDomainDriverExceptionCode.CONFIGURATION_ERROR,
        );
    }
  }

  async sendTestEmailFromMailbox({
    connectedAccount,
    toAddress,
    template,
    unsubscribeTopicId,
  }: {
    connectedAccount: ConnectedAccountEntity;
    toAddress: string;
    template: EmailingDomainEmailTemplate;
    unsubscribeTopicId?: string;
  }): Promise<EmailingDomainSendEmailResult> {
    const blockedAddresses =
      await this.messageSuppressionService.findBlockedRecipientAddresses({
        workspaceId: connectedAccount.workspaceId,
        sendKind: 'MARKETING',
        emailAddresses: [toAddress],
        unsubscribeTopicId,
      });

    if (blockedAddresses.size > 0) {
      throw new EmailingDomainException(
        `Test email recipient ${toAddress} is suppressed`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        { userFriendlyMessage: msg`${toAddress} has unsubscribed.` },
      );
    }

    const {
      entries: [{ messageId, headerMessageId, errorMessage }],
    } = await this.sendBatch({
      campaignBatch: {
        template,
        recipients: [{ email: toAddress, replacements: {} }],
        unsubscribeTopicId,
      },
      connectedAccount,
    });

    if (!isDefined(messageId)) {
      throw new EmailingDomainException(
        `Test email from ${connectedAccount.handle} was not sent: ${errorMessage}`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`The test email could not be sent from ${connectedAccount.handle}.`,
        },
      );
    }

    return {
      messageId,
      headerMessageId,
      deliveredRecipients: { to: [toAddress], cc: [], bcc: [] },
    };
  }

  private async sendBatchFromMailbox({
    campaignBatch,
    connectedAccount,
  }: {
    campaignBatch: CampaignBatch;
    connectedAccount: ConnectedAccountEntity;
  }): Promise<EmailingDomainSendEmailBatchResult> {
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
        const sendResult =
          await this.messagingMessageOutboundService.sendMessage(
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
}
