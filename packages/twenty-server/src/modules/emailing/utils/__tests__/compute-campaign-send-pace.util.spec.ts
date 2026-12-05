import { MessageChannelType } from 'twenty-shared/types';

import { computeCampaignSendPace } from 'src/modules/emailing/utils/compute-campaign-send-pace.util';

describe('computeCampaignSendPace', () => {
  it('should send full batches without waiting from a shared inbox', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL_GROUP,
        maxBatchSize: 50,
      }),
    ).toEqual({ batchSize: 50, batchIntervalMs: 0 });
  });

  it('should send one email every few seconds from a personal inbox', () => {
    expect(
      computeCampaignSendPace({
        messageChannelType: MessageChannelType.EMAIL,
        maxBatchSize: 50,
      }),
    ).toEqual({ batchSize: 1, batchIntervalMs: 3_000 });
  });
});
