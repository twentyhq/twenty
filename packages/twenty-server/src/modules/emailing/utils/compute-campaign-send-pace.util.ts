import { CAMPAIGN_INBOX_SEND_LIMITS } from 'twenty-shared/constants';
import { MessageChannelType } from 'twenty-shared/types';

const INBOX_SEND_INTERVAL_MS =
  60_000 / CAMPAIGN_INBOX_SEND_LIMITS.emailsPerMinute;

export const computeCampaignSendPace = ({
  messageChannelType,
  maxBatchSize,
}: {
  messageChannelType: MessageChannelType;
  maxBatchSize: number;
}): { batchSize: number; batchIntervalMs: number } => {
  switch (messageChannelType) {
    case MessageChannelType.EMAIL:
      return { batchSize: 1, batchIntervalMs: INBOX_SEND_INTERVAL_MS };
    default:
      return { batchSize: maxBatchSize, batchIntervalMs: 0 };
  }
};
