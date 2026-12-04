import { type EmailingDomainSendEmailBatchInput } from 'src/engine/core-modules/emailing-domain/drivers/types/emailing-domain-send-email-batch-input.type';

export type CampaignBatch = Pick<
  EmailingDomainSendEmailBatchInput,
  'template' | 'recipients' | 'unsubscribeTopicId'
>;
