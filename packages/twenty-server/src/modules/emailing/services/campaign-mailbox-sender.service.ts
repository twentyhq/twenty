import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  getDomainFromEmail,
  isDefined,
} from 'twenty-shared/utils';
import { IsNull } from 'typeorm';

import {
  EmailingDomainDriverException,
  EmailingDomainDriverExceptionCode,
} from 'src/engine/core-modules/emailing-domain/drivers/exceptions/emailing-domain-driver.exception';
import { type EmailingDomainBatchRecipient } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-batch-recipient.type';
import { type EmailingDomainEmailTemplate } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-email-template.type';
import { type EmailingDomainSendEmailResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-result.type';
import { UnsubscribeContentService } from 'src/engine/core-modules/emailing-domain/services/unsubscribe-content.service';
import { applyReplacementTags } from 'src/engine/core-modules/emailing-domain/utils/apply-replacement-tags.util';
import { getServerRecipientLinksBaseUrl } from 'src/engine/core-modules/emailing-domain/utils/get-server-recipient-links-base-url.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { type CampaignBatchSendOutcome } from 'src/modules/emailing/types/campaign-batch-send-outcome.type';
import { GmailMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/gmail/services/gmail-message-outbound.service';
import { ImapSmtpMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/imap/services/imap-smtp-message-outbound.service';
import { MicrosoftMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/drivers/microsoft/services/microsoft-message-outbound.service';
import { type MessageOutboundDriver } from 'src/modules/messaging/message-outbound-manager/interfaces/message-outbound-driver.interface';

// Sends campaign mail from the sender's own inbox, one message per
// recipient, with the same suppression and unsubscribe rules as the
// emailing domain path.
@Injectable()
export class CampaignMailboxSenderService {
  constructor(
    @InjectWorkspaceScopedRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: WorkspaceScopedRepository<ConnectedAccountEntity>,
    private readonly gmailMessageOutboundService: GmailMessageOutboundService,
    private readonly microsoftMessageOutboundService: MicrosoftMessageOutboundService,
    private readonly imapSmtpMessageOutboundService: ImapSmtpMessageOutboundService,
    private readonly emailingDomainSenderService: EmailingDomainSenderService,
    private readonly unsubscribeContentService: UnsubscribeContentService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async sendEmailBatch({
    workspaceId,
    connectedAccountId,
    template,
    recipients,
    unsubscribeTopicId,
  }: {
    workspaceId: string;
    connectedAccountId: string;
    template: EmailingDomainEmailTemplate;
    recipients: EmailingDomainBatchRecipient[];
    unsubscribeTopicId?: string;
  }): Promise<CampaignBatchSendOutcome> {
    const connectedAccount = await this.findSendingConnectedAccountOrThrow({
      workspaceId,
      connectedAccountId,
    });
    const outboundDriver = this.getOutboundDriverOrThrow(connectedAccount);

    const blockedAddresses =
      await this.emailingDomainSenderService.findBlockedRecipientAddresses({
        workspaceId,
        sendKind: 'MARKETING',
        emailAddresses: recipients.map((recipient) => recipient.email),
        unsubscribeTopicId,
      });

    const deliverableRecipients: EmailingDomainBatchRecipient[] = [];
    const deliverableRecipientIndexes: number[] = [];
    const suppressedRecipientIndexes: number[] = [];

    recipients.forEach((recipient, recipientIndex) => {
      if (blockedAddresses.has(recipient.email.trim().toLowerCase())) {
        suppressedRecipientIndexes.push(recipientIndex);

        return;
      }

      deliverableRecipients.push(recipient);
      deliverableRecipientIndexes.push(recipientIndex);
    });

    if (deliverableRecipients.length === 0) {
      return { entries: [], suppressedRecipientIndexes };
    }

    const unsubscribableBatch = this.unsubscribeContentService.addToBatch(
      {
        sendKind: 'MARKETING',
        workspaceId,
        domain: getDomainFromEmail(connectedAccount.handle) ?? '',
        from: connectedAccount.handle,
        template,
        recipients: deliverableRecipients,
        unsubscribeTopicId,
      },
      getServerRecipientLinksBaseUrl(
        this.twentyConfigService.get('SERVER_URL'),
      ),
    );

    const entries: CampaignBatchSendOutcome['entries'] = [];

    for (const [
      deliverableIndex,
      recipient,
    ] of unsubscribableBatch.recipients.entries()) {
      const recipientIndex = deliverableRecipientIndexes[deliverableIndex];
      const render = (templatePart: string) =>
        applyReplacementTags(templatePart, recipient.replacements);

      try {
        const result = await outboundDriver.sendMessage(
          {
            to: recipient.email,
            subject: render(unsubscribableBatch.template.subject),
            body: render(unsubscribableBatch.template.text),
            html: isNonEmptyString(unsubscribableBatch.template.html)
              ? render(unsubscribableBatch.template.html)
              : '',
            headers: recipient.headers,
          },
          connectedAccount,
        );

        entries.push({
          recipientIndex,
          messageId: result.messageExternalId ?? result.headerMessageId,
          headerMessageId: result.headerMessageId,
          threadExternalId: result.threadExternalId ?? null,
          errorMessage: null,
        });
      } catch (error) {
        // Throwing once the inbox has taken part of the batch would re-queue
        // recipients it already mailed, so the rest are reported failed.
        if (entries.length === 0) {
          throw error;
        }

        entries.push({
          recipientIndex,
          messageId: null,
          headerMessageId: null,
          threadExternalId: null,
          errorMessage: error instanceof Error ? error.message : String(error),
        });

        break;
      }
    }

    return { entries, suppressedRecipientIndexes };
  }

  async sendEmail({
    workspaceId,
    connectedAccountId,
    to,
    template,
    unsubscribeTopicId,
  }: {
    workspaceId: string;
    connectedAccountId: string;
    to: string;
    template: EmailingDomainEmailTemplate;
    unsubscribeTopicId?: string;
  }): Promise<EmailingDomainSendEmailResult> {
    const { entries } = await this.sendEmailBatch({
      workspaceId,
      connectedAccountId,
      template,
      recipients: [{ email: to, replacements: {} }],
      unsubscribeTopicId,
    });

    const [sentEntry] = entries;

    if (!isDefined(sentEntry?.messageId)) {
      throw new EmailingDomainDriverException(
        `${to} is suppressed and cannot receive this email`,
        EmailingDomainDriverExceptionCode.ALL_RECIPIENTS_SUPPRESSED,
      );
    }

    return {
      messageId: sentEntry.messageId,
      headerMessageId: sentEntry.headerMessageId,
      deliveredRecipients: { to: [to], cc: [], bcc: [] },
    };
  }

  private async findSendingConnectedAccountOrThrow({
    workspaceId,
    connectedAccountId,
  }: {
    workspaceId: string;
    connectedAccountId: string;
  }): Promise<ConnectedAccountEntity> {
    const connectedAccount = await this.connectedAccountRepository.findOne(
      workspaceId,
      { where: { id: connectedAccountId, archivedAt: IsNull() } },
    );

    if (
      !isDefined(connectedAccount) ||
      !canConnectedAccountPerformEmailOperation({
        connectedAccount,
        operation: EmailOperation.SEND,
      })
    ) {
      throw new EmailingDomainDriverException(
        `Connected account ${connectedAccountId} is no longer an inbox that can send`,
        EmailingDomainDriverExceptionCode.CONFIGURATION_ERROR,
      );
    }

    return connectedAccount;
  }

  private getOutboundDriverOrThrow(
    connectedAccount: ConnectedAccountEntity,
  ): MessageOutboundDriver {
    switch (connectedAccount.provider) {
      case ConnectedAccountProvider.GOOGLE:
        return this.gmailMessageOutboundService;
      case ConnectedAccountProvider.MICROSOFT:
        return this.microsoftMessageOutboundService;
      case ConnectedAccountProvider.IMAP_SMTP_CALDAV:
        return this.imapSmtpMessageOutboundService;
      default:
        throw new EmailingDomainDriverException(
          `Connected account ${connectedAccount.id} is a ${connectedAccount.provider} account, not a personal inbox`,
          EmailingDomainDriverExceptionCode.CONFIGURATION_ERROR,
        );
    }
  }
}
