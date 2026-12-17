import { describe, expect, it } from 'vitest';

import { getFreeCallRecordingAllowance } from 'src/logic-functions/domain/get-free-call-recording-allowance.util';

const ORGANIZATION_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: false,
  seats: 2,
  currentPeriodStart: '2026-12-14T00:00:00.000Z',
  currentPeriodEnd: '2027-01-14T00:00:00.000Z',
};

describe('getFreeCallRecordingAllowance', () => {
  it('gives 20 hours per seat for the billing period on the Organization plan', () => {
    expect(getFreeCallRecordingAllowance(ORGANIZATION_SUBSCRIPTION)).toEqual({
      freeMinutes: 2_400,
      usedMinutesKey: 'free-call-minutes:2026-12-14T00:00:00.000Z',
      resetsAt: '2027-01-14T00:00:00.000Z',
    });
  });

  it('gives 5 hours for the whole trial, whatever the seats', () => {
    expect(
      getFreeCallRecordingAllowance({
        ...ORGANIZATION_SUBSCRIPTION,
        isTrialing: true,
        seats: 12,
      }),
    ).toEqual({
      freeMinutes: 300,
      usedMinutesKey: 'free-call-minutes:trial',
      resetsAt: undefined,
    });
  });

  it.each([
    { case: 'another plan', subscription: { planKey: 'PRO_V2' } },
    { case: 'an unknown plan', subscription: { planKey: null } },
    { case: 'no billed seat', subscription: { seats: 0 } },
  ])('gives nothing on $case', ({ subscription }) => {
    expect(
      getFreeCallRecordingAllowance({
        ...ORGANIZATION_SUBSCRIPTION,
        ...subscription,
      }),
    ).toBeUndefined();
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])(
    'gives nothing when the seat count is %s',
    (seats) => {
      expect(
        getFreeCallRecordingAllowance({ ...ORGANIZATION_SUBSCRIPTION, seats }),
      ).toBeUndefined();
    },
  );

  it('gives nothing when a subscription has no seat count', () => {
    const subscriptionWithoutSeats = JSON.parse(
      JSON.stringify({
        planKey: 'ORGANIZATION_V2',
        isTrialing: false,
        currentPeriodStart: '2026-12-14T00:00:00.000Z',
        currentPeriodEnd: '2027-01-14T00:00:00.000Z',
      }),
    );

    expect(
      getFreeCallRecordingAllowance(subscriptionWithoutSeats),
    ).toBeUndefined();
  });

  it('gives nothing without a subscription', () => {
    expect(getFreeCallRecordingAllowance(null)).toBeUndefined();
  });
});
