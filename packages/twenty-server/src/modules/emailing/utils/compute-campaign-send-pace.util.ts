import { CAMPAIGN_INBOX_SEND_LIMITS } from 'twenty-shared/constants';
import { MessageChannelType } from 'twenty-shared/types';

const ONE_MINUTE_IN_MS = 60_000;

const INBOX_SEND_INTERVAL_MS =
  ONE_MINUTE_IN_MS / CAMPAIGN_INBOX_SEND_LIMITS.emailsPerMinute;

export const computeCampaignSendPace = ({
  messageChannelType,
  maxBatchSize,
  recipientIntervalMs,
}: {
  messageChannelType: MessageChannelType;
  maxBatchSize: number;
  recipientIntervalMs: number;
}): { batchSize: number; batchIntervalMs: number } => {
  switch (messageChannelType) {
    case MessageChannelType.EMAIL:
      return {
        batchSize: 1,
        batchIntervalMs: Math.max(recipientIntervalMs, INBOX_SEND_INTERVAL_MS),
      };
    default: {
      const batchSize = Math.min(
        maxBatchSize,
        Math.ceil(ONE_MINUTE_IN_MS / recipientIntervalMs),
      );

      return { batchSize, batchIntervalMs: batchSize * recipientIntervalMs };
    }
  }
};
