import { type ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { type UsageLimitSpeedService } from 'src/engine/core-modules/usage-limit/services/usage-limit-speed.service';
import { CampaignSendSlotService } from 'src/modules/emailing/services/campaign-send-slot.service';

describe('CampaignSendSlotService.findMailboxSendSlotRefusal', () => {
  const tryConsumeTokenBuckets = jest.fn();

  const service = new CampaignSendSlotService(
    {} as UsageLimitSpeedService,
    { tryConsumeTokenBuckets } as unknown as ThrottlerService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('admits a send while the inbox has a slot', async () => {
    tryConsumeTokenBuckets.mockResolvedValue([1, -1, 0]);

    await expect(
      service.findMailboxSendSlotRefusal({ connectedAccountId: 'account-1' }),
    ).resolves.toBeNull();
    expect(tryConsumeTokenBuckets).toHaveBeenCalledWith({
      buckets: [
        {
          key: 'campaign-mailbox-send:account-1',
          burst: 1,
          refillPerWindow: 20,
          windowMs: 60_000,
        },
      ],
      tokensToConsume: 1,
      allowPartial: false,
    });
  });

  it('defers a send that would go past the inbox rate', async () => {
    tryConsumeTokenBuckets.mockResolvedValue([0, 0, 2_400]);

    await expect(
      service.findMailboxSendSlotRefusal({ connectedAccountId: 'account-1' }),
    ).resolves.toEqual({
      retryDelayMs: 2_400,
      windowMs: 60_000,
      limitValue: null,
    });
  });
});
