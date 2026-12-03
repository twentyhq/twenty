import { CAMPAIGN_MAILBOX_SENDS_PER_MINUTE } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type CampaignSendPacing } from 'src/engine/core-modules/emailing-domain/types/campaign-send-pacing.type';
import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';

const MAILBOX_SEND_INTERVAL_MS = 60_000 / CAMPAIGN_MAILBOX_SENDS_PER_MINUTE;

// Keyed per campaign so one campaign's spread never delays another's. Campaigns
// sharing an inbox are held to its rate when each send runs.
export const computeCampaignSendPacing = ({
  sender,
  campaignId,
  sendJobCount,
  spreadOverMinutes,
}: {
  sender: Pick<CampaignSender, 'connectedAccountId'>;
  campaignId: string;
  sendJobCount: number;
  spreadOverMinutes?: number;
}): CampaignSendPacing | undefined => {
  const spreadIntervalMs =
    isDefined(spreadOverMinutes) && sendJobCount > 0
      ? Math.floor((spreadOverMinutes * 60_000) / sendJobCount)
      : 0;

  const intervalMs = isDefined(sender.connectedAccountId)
    ? Math.max(spreadIntervalMs, MAILBOX_SEND_INTERVAL_MS)
    : spreadIntervalMs;

  if (intervalMs === 0) {
    return undefined;
  }

  return { groupKey: `campaign:${campaignId}`, intervalMs };
};
