import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';
import { type CampaignRecipient } from 'src/engine/core-modules/emailing-domain/types/campaign-recipient.type';

export type MaterializeCampaignJobData = CampaignSender & {
  workspaceId: string;
  campaignId: string;
  messageChannelId: string;
  recipients: CampaignRecipient[];
  userWorkspaceId: string;
  spreadOverMinutes?: number;
};
