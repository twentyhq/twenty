import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';

// Job payloads carry the sender among other fields; this keeps only the one
// that is set, so spreading it never writes the other key as undefined.
export const pickCampaignSender = (sender: CampaignSender): CampaignSender =>
  sender.connectedAccountId !== undefined
    ? { connectedAccountId: sender.connectedAccountId }
    : { emailingDomainId: sender.emailingDomainId };
