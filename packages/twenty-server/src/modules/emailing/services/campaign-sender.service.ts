import { Injectable } from '@nestjs/common';

import { ConnectedAccountProvider } from 'twenty-shared/types';

import {
  EmailingDomainDriverException,
  EmailingDomainDriverExceptionCode,
} from 'src/engine/core-modules/emailing-domain/drivers/exceptions/emailing-domain-driver.exception';
import { type EmailingDomainSendEmailBatchResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-result.type';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { type CampaignBatch } from 'src/modules/emailing/types/campaign-batch.type';

@Injectable()
export class CampaignSenderService {
  constructor(
    private readonly emailingDomainSenderService: EmailingDomainSenderService,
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
      default:
        throw new EmailingDomainDriverException(
          `Provider ${connectedAccount.provider} does not support sending campaigns`,
          EmailingDomainDriverExceptionCode.CONFIGURATION_ERROR,
        );
    }
  }
}
