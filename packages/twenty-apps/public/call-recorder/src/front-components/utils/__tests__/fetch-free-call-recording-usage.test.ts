import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchFreeCallRecordingUsage } from 'src/front-components/utils/fetch-free-call-recording-usage.util';

const getBillingSubscriptionMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/billing', () => ({
  getBillingSubscription: getBillingSubscriptionMock,
}));

const ORGANIZATION_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: false,
  seats: 2,
  currentPeriodStart: '2026-12-14T00:00:00.000Z',
  currentPeriodEnd: '2027-01-14T00:00:00.000Z',
};

const NOW = new Date('2026-12-17T15:00:00.000Z');

const buildMetadataClient = (value: unknown) => ({
  query: vi
    .fn()
    .mockResolvedValue({ appKeyValue: value === null ? null : { value } }),
});

describe('fetchFreeCallRecordingUsage', () => {
  beforeEach(() => {
    getBillingSubscriptionMock.mockReset();
    getBillingSubscriptionMock.mockResolvedValue(ORGANIZATION_SUBSCRIPTION);
  });

  it('reads the minutes used in the current calendar month', async () => {
    const metadataClient = buildMetadataClient(440);

    expect(
      await fetchFreeCallRecordingUsage({ metadataClient, now: NOW }),
    ).toEqual({
      freeMinutes: 2_400,
      usedMinutes: 440,
      resetsAt: '2027-01-01T00:00:00.000Z',
    });
    expect(metadataClient.query).toHaveBeenCalledWith({
      appKeyValue: {
        __args: {
          key: 'free-call-minutes:2026-12',
          scope: 'WORKSPACE',
        },
        value: true,
      },
    });
  });

  it('reports no use before the first recording of the period', async () => {
    expect(
      await fetchFreeCallRecordingUsage({
        metadataClient: buildMetadataClient(null),
        now: NOW,
      }),
    ).toMatchObject({ usedMinutes: 0 });
  });

  it('returns nothing when the plan has no free minutes', async () => {
    getBillingSubscriptionMock.mockResolvedValue(null);

    const metadataClient = buildMetadataClient(0);

    expect(
      await fetchFreeCallRecordingUsage({ metadataClient, now: NOW }),
    ).toBeUndefined();
    expect(metadataClient.query).not.toHaveBeenCalled();
  });
});
