import { CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT } from 'twenty-shared/constants';

import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { EmailingDomainExceptionCode } from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';
import { CampaignMailboxSendAllowanceService } from 'src/modules/emailing/services/campaign-mailbox-send-allowance.service';

const buildInMemoryCacheStorage = () => {
  const values = new Map<string, number>();

  return {
    get: async (key: string) => values.get(key),
    incrBy: async (key: string, increment: number) => {
      const value = (values.get(key) ?? 0) + increment;

      values.set(key, value);

      return value;
    },
    expire: async () => true,
  } as unknown as CacheStorageService;
};

describe('CampaignMailboxSendAllowanceService', () => {
  let service: CampaignMailboxSendAllowanceService;

  const inbox = {
    connectedAccountId: 'connected-account-1',
    handle: 'jane@acme.com',
  };

  beforeEach(() => {
    service = new CampaignMailboxSendAllowanceService(
      buildInMemoryCacheStorage(),
    );
  });

  it('lets a campaign up to the daily limit through', async () => {
    await expect(
      service.reserveOrThrow({
        ...inbox,
        recipientCount: CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
      }),
    ).resolves.toBeDefined();
  });

  it('refuses a campaign larger than what is left today, without spending any of it', async () => {
    await service.reserveOrThrow({ ...inbox, recipientCount: 400 });

    await expect(
      service.reserveOrThrow({ ...inbox, recipientCount: 101 }),
    ).rejects.toMatchObject({
      code: EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
    });

    await expect(
      service.reserveOrThrow({ ...inbox, recipientCount: 100 }),
    ).resolves.toBeDefined();
  });

  it('checks the remaining allowance without reserving it', async () => {
    await service.assertCanSendOrThrow({ ...inbox, recipientCount: 300 });

    await expect(
      service.reserveOrThrow({
        ...inbox,
        recipientCount: CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
      }),
    ).resolves.toBeDefined();

    await expect(
      service.assertCanSendOrThrow({ ...inbox, recipientCount: 1 }),
    ).rejects.toMatchObject({
      code: EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
    });
  });

  it('gives a released reservation back', async () => {
    const reservation = await service.reserveOrThrow({
      ...inbox,
      recipientCount: CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
    });

    await service.release(reservation);

    await expect(
      service.reserveOrThrow({
        ...inbox,
        recipientCount: CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
      }),
    ).resolves.toBeDefined();
  });

  it('releases into the day it was reserved in, not the day after', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-03T23:59:59.000Z'));

    const reservation = await service.reserveOrThrow({
      ...inbox,
      recipientCount: 300,
    });

    jest.setSystemTime(new Date('2026-12-04T00:00:01.000Z'));
    await service.release(reservation);

    await expect(
      service.reserveOrThrow({
        ...inbox,
        recipientCount: CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
      }),
    ).resolves.toBeDefined();
    await expect(
      service.reserveOrThrow({ ...inbox, recipientCount: 1 }),
    ).rejects.toThrow();

    jest.useRealTimers();
  });

  it('counts each inbox separately', async () => {
    await service.reserveOrThrow({
      ...inbox,
      recipientCount: CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
    });

    await expect(
      service.reserveOrThrow({
        connectedAccountId: 'connected-account-2',
        handle: 'john@acme.com',
        recipientCount: 1,
      }),
    ).resolves.toBeDefined();
  });
});
