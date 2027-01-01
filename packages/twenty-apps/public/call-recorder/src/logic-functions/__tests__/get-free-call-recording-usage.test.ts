import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getFreeCallRecordingUsageHandler } from 'src/logic-functions/get-free-call-recording-usage';

const { getBillingSubscriptionMock, kvGetMock } = vi.hoisted(() => ({
  getBillingSubscriptionMock: vi.fn(),
  kvGetMock: vi.fn(),
}));

vi.mock('twenty-sdk/billing', () => ({
  getBillingSubscription: getBillingSubscriptionMock,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: kvGetMock },
}));

const ORGANIZATION_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: false,
  seats: 2,
  currentPeriodEnd: '2027-01-14T00:00:00.000Z',
};

describe('getFreeCallRecordingUsageHandler', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-17T15:00:00.000Z') });
    getBillingSubscriptionMock.mockReset();
    kvGetMock.mockReset();
    getBillingSubscriptionMock.mockResolvedValue(ORGANIZATION_SUBSCRIPTION);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the minutes used in the current calendar month', async () => {
    kvGetMock.mockResolvedValue(440);

    expect(await getFreeCallRecordingUsageHandler()).toEqual({
      freeMinutes: 2_400,
      usedMinutes: 440,
      resetsAt: '2027-01-01T00:00:00.000Z',
    });
    expect(kvGetMock).toHaveBeenCalledWith('free-call-minutes:2026-12', {
      scope: 'WORKSPACE',
    });
  });

  it('reports no use before the first recording of the month', async () => {
    kvGetMock.mockResolvedValue(null);

    expect(await getFreeCallRecordingUsageHandler()).toMatchObject({
      usedMinutes: 0,
    });
  });

  it('caps the used minutes at the free minutes', async () => {
    kvGetMock.mockResolvedValue(3_000);

    expect(await getFreeCallRecordingUsageHandler()).toMatchObject({
      usedMinutes: 2_400,
    });
  });

  it('returns null when the plan has no free minutes', async () => {
    getBillingSubscriptionMock.mockResolvedValue(null);

    expect(await getFreeCallRecordingUsageHandler()).toBeNull();
    expect(kvGetMock).not.toHaveBeenCalled();
  });
});
