import { type EmailingDomainSendEmailBatchResult } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-result.type';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type CampaignBatch } from 'src/modules/messaging/message-outbound-manager/types/campaign-batch.type';

export type CampaignOutboundDriver = {
  sendCampaignBatch(
    campaignBatch: CampaignBatch,
    connectedAccount: ConnectedAccountEntity,
  ): Promise<EmailingDomainSendEmailBatchResult>;
};
