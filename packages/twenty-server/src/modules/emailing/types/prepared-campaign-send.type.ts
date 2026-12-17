import { type CampaignAudienceResolution } from 'src/engine/core-modules/emailing-domain/types/campaign-audience-resolution.type';
import { type MessageChannelDTO } from 'src/engine/metadata-modules/message-channel/dtos/message-channel.dto';
import { type MessageCampaignStatus } from 'twenty-shared/types';

export type PreparedCampaignSend = {
  roleIds: string[];
  messageChannel: Pick<MessageChannelDTO, 'id' | 'type' | 'handle'>;
  sendableRecipients: CampaignAudienceResolution['sendableRecipients'];
  audience: CampaignAudienceResolution['audience'];
  expectedStatus: MessageCampaignStatus;
  expectedScheduledAt: Date | null;
};
