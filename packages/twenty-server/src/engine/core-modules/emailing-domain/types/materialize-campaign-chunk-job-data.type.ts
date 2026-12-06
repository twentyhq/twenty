import { type CampaignSendPacing } from 'src/engine/core-modules/emailing-domain/types/campaign-send-pacing.type';
import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';
import { type CampaignMessageRecipient } from 'src/modules/emailing/types/campaign-message-recipient.type';

export type MaterializeCampaignChunkJobData = CampaignSender & {
  workspaceId: string;
  campaignId: string;
  messageChannelId: string;
  userWorkspaceId: string;
  // Stamped once by the planning job so every chunk shares one receivedAt,
  // the way a single looping job used to.
  receivedAtIso: string;
  // False for recipients a previous attempt already materialised: their rows
  // exist and only the send job is missing.
  shouldCreateMessages: boolean;
  recipients: CampaignMessageRecipient[];
  sendPacing?: CampaignSendPacing;
};
