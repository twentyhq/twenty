import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';

export type SendCampaignEmailBatchJobData = CampaignSender & {
  workspaceId: string;
  campaignId: string;
  userWorkspaceId: string;
  recipients: { messageId: string; personId: string; email: string }[];
  rateLimitedAttemptCount?: number;
};
