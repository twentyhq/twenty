import { CAMPAIGN_MAILBOX_SENDS_PER_MINUTE } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type CampaignSendPacing } from 'src/engine/core-modules/emailing-domain/types/campaign-send-pacing.type';
import { type CampaignSender } from 'src/engine/core-modules/emailing-domain/types/campaign-sender.type';

const MAILBOX_SEND_INTERVAL_MS = 60_000 / CAMPAIGN_MAILBOX_SENDS_PER_MINUTE;

// An inbox is paced under one key across all of its campaigns, so two
// campaigns running at once still share its per-minute limit.
export const computeCampaignSendPacing = ({
  sender,
  campaignId,
  sendJobCount,
  spreadOverMinutes,
}: {
  sender: CampaignSender;
  campaignId: string;
  sendJobCount: number;
  spreadOverMinutes?: number;
}): CampaignSendPacing | undefined => {
  const spreadIntervalMs =
    isDefined(spreadOverMinutes) && sendJobCount > 0
      ? Math.floor((spreadOverMinutes * 60_000) / sendJobCount)
      : 0;

  if (isDefined(sender.connectedAccountId)) {
    return {
      groupKey: `campaignMailbox:${sender.connectedAccountId}`,
      intervalMs: Math.max(spreadIntervalMs, MAILBOX_SEND_INTERVAL_MS),
    };
  }

  if (spreadIntervalMs === 0) {
    return undefined;
  }

  return { groupKey: `campaign:${campaignId}`, intervalMs: spreadIntervalMs };
};
