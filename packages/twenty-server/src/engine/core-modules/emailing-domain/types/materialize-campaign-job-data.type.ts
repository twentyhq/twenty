import { type CampaignRecipient } from 'src/engine/core-modules/emailing-domain/types/campaign-recipient.type';

export type MaterializeCampaignJobData = {
  workspaceId: string;
  campaignId: string;
  messageChannelId: string;
  recipients: CampaignRecipient[];
  userWorkspaceId: string;
  spreadOverMinutes?: number;
};
