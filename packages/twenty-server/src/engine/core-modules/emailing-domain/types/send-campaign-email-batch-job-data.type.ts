import { type QueueJobSettings } from 'src/engine/core-modules/message-queue/drivers/interfaces/job-options.interface';

export type SendCampaignEmailBatchJobData = {
  workspaceId: string;
  campaignId: string;
  userWorkspaceId: string;
  recipients: { messageId: string; personId: string; email: string }[];
  pace?: Pick<QueueJobSettings, 'groupKey' | 'limiter'>;
  rateLimitedAttemptCount?: number;
};
