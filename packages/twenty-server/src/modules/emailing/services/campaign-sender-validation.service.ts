import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { MessageChannelType } from 'twenty-shared/types';
import { getDomainFromEmail, isDefined } from 'twenty-shared/utils';

import { EmailingDomainStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-status.type';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageChannelMetadataService } from 'src/engine/metadata-modules/message-channel/message-channel-metadata.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { CampaignInboxSendAllowanceService } from 'src/modules/emailing/services/campaign-inbox-send-allowance.service';

@Injectable()
export class CampaignSenderValidationService {
  constructor(
    @InjectWorkspaceScopedRepository(EmailingDomainEntity)
    private readonly emailingDomainRepository: WorkspaceScopedRepository<EmailingDomainEntity>,
    private readonly messageChannelMetadataService: MessageChannelMetadataService,
    private readonly campaignInboxSendAllowanceService: CampaignInboxSendAllowanceService,
  ) {}

  async validateSenderOrThrow({
    workspaceId,
    userWorkspaceId,
    fromAddress,
    messageChannel,
    recipientCount,
    sendAt,
  }: {
    workspaceId: string;
    userWorkspaceId?: string | null;
    fromAddress: string;
    messageChannel: MessageChannelEntity | null;
    recipientCount: number;
    sendAt: Date;
  }): Promise<void> {
    const isInboxOfAnotherMember =
      !isDefined(messageChannel) &&
      (await this.messageChannelMetadataService.isInboxOfAnotherMember({
        handle: fromAddress,
        userWorkspaceId,
        workspaceId,
      }));

    if (isInboxOfAnotherMember) {
      throw new EmailingDomainException(
        `${fromAddress} is the personal inbox of another member`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`Only its owner can send from the personal inbox ${fromAddress}. Pick another sender.`,
        },
      );
    }

    switch (messageChannel?.type) {
      case MessageChannelType.EMAIL:
        await this.validateMailboxOrThrow({
          messageChannel,
          recipientCount,
          sendAt,
        });
        break;
      default:
        await this.findSendReadyEmailingDomainOrThrow({
          workspaceId,
          fromAddress,
        });
    }
  }

  async findSendReadyEmailingDomainOrThrow({
    workspaceId,
    fromAddress,
  }: {
    workspaceId: string;
    fromAddress: string;
  }): Promise<EmailingDomainEntity> {
    const emailingDomain = await this.emailingDomainRepository.findOne(
      workspaceId,
      {
        where: {
          domain: getDomainFromEmail(fromAddress)?.toLowerCase(),
          status: EmailingDomainStatus.VERIFIED,
        },
      },
    );

    if (!isDefined(emailingDomain)) {
      throw new EmailingDomainException(
        `No verified emailing domain matches the from address ${fromAddress}`,
        EmailingDomainExceptionCode.EMAILING_DOMAIN_NOT_VERIFIED,
      );
    }

    if (
      emailingDomain.unsubscribeHostnameStatus !==
        UnsubscribeHostnameStatus.ACTIVE ||
      !isNonEmptyString(emailingDomain.unsubscribeHostname)
    ) {
      throw new EmailingDomainException(
        `Cannot send email for ${emailingDomain.domain}: unsubscribe domain is not active (status: ${emailingDomain.unsubscribeHostnameStatus})`,
        EmailingDomainExceptionCode.EMAILING_DOMAIN_UNSUBSCRIBE_NOT_READY,
      );
    }

    return emailingDomain;
  }

  private async validateMailboxOrThrow({
    messageChannel,
    recipientCount,
    sendAt,
  }: {
    messageChannel: Pick<MessageChannelEntity, 'id' | 'connectedAccount'>;
    recipientCount: number;
    sendAt: Date;
  }): Promise<void> {
    const { authFailedAt, handle } = messageChannel.connectedAccount;

    if (isDefined(authFailedAt)) {
      throw new EmailingDomainException(
        `Message channel ${messageChannel.id} cannot send: its connected account must be reconnected`,
        EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
        {
          userFriendlyMessage: msg`Reconnect ${handle} in Settings to send from it.`,
        },
      );
    }

    await this.campaignInboxSendAllowanceService.validateAllowanceOrThrow({
      messageChannelId: messageChannel.id,
      handle,
      recipientCount,
      sendAt,
    });
  }
}
