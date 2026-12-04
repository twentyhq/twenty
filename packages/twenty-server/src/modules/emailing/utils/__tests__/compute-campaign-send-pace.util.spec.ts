import { MessageChannelType } from 'twenty-shared/types';

import { computeCampaignSendPace } from 'src/modules/emailing/utils/compute-campaign-send-pace.util';

describe('computeCampaignSendPace', () => {
  it('should send full batches without waiting when a shared inbox campaign is not spread', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL_GROUP,
        maxBatchSize: 50,
        recipientIntervalMs: 0,
      }),
    ).toEqual({ batchSize: 50, batchIntervalMs: 0 });
  });

  it('should keep full batches when spreading a large campaign', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL_GROUP,
        maxBatchSize: 50,
        recipientIntervalMs: 100,
      }),
    ).toEqual({ batchSize: 50, batchIntervalMs: 5_000 });
  });

  it('should send one email at a time when spreading a small campaign', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL_GROUP,
        maxBatchSize: 50,
        recipientIntervalMs: 90_000,
      }),
    ).toEqual({ batchSize: 1, batchIntervalMs: 90_000 });
  });

  it('should never send from a personal inbox faster than its limit', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL,
        maxBatchSize: 50,
        recipientIntervalMs: 0,
      }),
    ).toEqual({ batchSize: 1, batchIntervalMs: 3_000 });
  });

  it('should send from a personal inbox slower than its limit when spreading', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL,
        maxBatchSize: 50,
        recipientIntervalMs: 144_000,
      }),
    ).toEqual({ batchSize: 1, batchIntervalMs: 144_000 });
  });
});
