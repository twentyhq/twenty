import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { consumeFreeCallRecordingMinutes } from 'src/logic-functions/data/consume-free-call-recording-minutes.util';

const { getBillingSubscriptionMock, kvGetMock, kvSetMock } = vi.hoisted(() => ({
  getBillingSubscriptionMock: vi.fn(),
  kvGetMock: vi.fn(),
  kvSetMock: vi.fn(),
}));

vi.mock('twenty-sdk/billing', () => ({
  getBillingSubscription: getBillingSubscriptionMock,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: kvGetMock, set: kvSetMock },
}));

const TRIAL_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: true,
  seats: 1,
  currentPeriodStart: '2026-12-14T00:00:00.000Z',
  currentPeriodEnd: '2026-12-28T00:00:00.000Z',
};

describe('consumeFreeCallRecordingMinutes', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    getBillingSubscriptionMock.mockReset();
    kvGetMock.mockReset();
    kvSetMock.mockReset();
    getBillingSubscriptionMock.mockResolvedValue(TRIAL_SUBSCRIPTION);
    kvSetMock.mockResolvedValue(undefined);
  });

  it('uses free minutes and records them for the workspace', async () => {
    kvGetMock.mockResolvedValue(280);

    expect(await consumeFreeCallRecordingMinutes(30)).toBe(20);
    expect(kvGetMock).toHaveBeenCalledWith('free-call-minutes:trial', {
      scope: 'WORKSPACE',
    });
    expect(kvSetMock).toHaveBeenCalledWith('free-call-minutes:trial', 300, {
      scope: 'WORKSPACE',
    });
  });

  it('starts from zero when nothing was used yet', async () => {
    kvGetMock.mockResolvedValue(null);

    expect(await consumeFreeCallRecordingMinutes(30)).toBe(30);
    expect(kvSetMock).toHaveBeenCalledWith('free-call-minutes:trial', 30, {
      scope: 'WORKSPACE',
    });
  });

  it('writes nothing once free minutes are used up', async () => {
    kvGetMock.mockResolvedValue(300);

    expect(await consumeFreeCallRecordingMinutes(30)).toBe(0);
    expect(kvSetMock).not.toHaveBeenCalled();
  });

  it('counts paid plan minutes in the current calendar month', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-17T15:00:00.000Z'));
    getBillingSubscriptionMock.mockResolvedValue({
      ...TRIAL_SUBSCRIPTION,
      isTrialing: false,
    });
    kvGetMock.mockResolvedValue(100);

    expect(await consumeFreeCallRecordingMinutes(30)).toBe(30);
    expect(kvSetMock).toHaveBeenCalledWith('free-call-minutes:2026-12', 130, {
      scope: 'WORKSPACE',
    });
  });

  it('gives nothing on a plan without free minutes', async () => {
    getBillingSubscriptionMock.mockResolvedValue({
      ...TRIAL_SUBSCRIPTION,
      isTrialing: false,
      planKey: 'PRO_V2',
    });

    expect(await consumeFreeCallRecordingMinutes(30)).toBe(0);
    expect(kvGetMock).not.toHaveBeenCalled();
  });
});
