import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCreditsUnavailableFailureReason } from 'src/logic-functions/data/get-credits-unavailable-failure-reason.util';

const { getBillingSubscriptionMock, getCreditAvailabilityMock, kvGetMock } =
  vi.hoisted(() => ({
    getBillingSubscriptionMock: vi.fn(),
    getCreditAvailabilityMock: vi.fn(),
    kvGetMock: vi.fn(),
  }));

vi.mock('twenty-sdk/billing', () => ({
  getBillingSubscription: getBillingSubscriptionMock,
  getCreditAvailability: getCreditAvailabilityMock,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: kvGetMock },
}));

const TRIAL_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: true,
  seats: 1,
  currentPeriodEnd: '2026-12-28T00:00:00.000Z',
};

describe('getCreditsUnavailableFailureReason', () => {
  beforeEach(() => {
    getBillingSubscriptionMock.mockReset();
    getCreditAvailabilityMock.mockReset();
    kvGetMock.mockReset();
    getBillingSubscriptionMock.mockResolvedValue(TRIAL_SUBSCRIPTION);
    getCreditAvailabilityMock.mockResolvedValue({
      hasAvailableCredits: false,
      reason: 'no-credits',
    });
    kvGetMock.mockResolvedValue(280);
  });

  it('reports nothing when the workspace has credits', async () => {
    getCreditAvailabilityMock.mockResolvedValue({ hasAvailableCredits: true });

    expect(await getCreditsUnavailableFailureReason()).toBeUndefined();
    expect(getBillingSubscriptionMock).not.toHaveBeenCalled();
  });

  it('reports nothing without credits while free minutes remain', async () => {
    expect(await getCreditsUnavailableFailureReason()).toBeUndefined();
  });

  it('reports no credits once the free minutes are used up', async () => {
    kvGetMock.mockResolvedValue(300);

    expect(await getCreditsUnavailableFailureReason()).toBe(
      'workspace_out_of_credits',
    );
  });

  it('reports no credits on a plan without free minutes', async () => {
    getBillingSubscriptionMock.mockResolvedValue({
      ...TRIAL_SUBSCRIPTION,
      isTrialing: false,
      planKey: 'PRO_V2',
    });

    expect(await getCreditsUnavailableFailureReason()).toBe(
      'workspace_out_of_credits',
    );
  });

  it.each([
    {
      reason: 'no-subscription',
      failureReason: 'workspace_without_subscription',
    },
    { reason: 'workspace-suspended', failureReason: 'workspace_suspended' },
  ])(
    'keeps blocking on $reason whatever the free minutes',
    async ({ reason, failureReason }) => {
      getCreditAvailabilityMock.mockResolvedValue({
        hasAvailableCredits: false,
        reason,
      });

      expect(await getCreditsUnavailableFailureReason()).toBe(failureReason);
      expect(getBillingSubscriptionMock).not.toHaveBeenCalled();
    },
  );
});
