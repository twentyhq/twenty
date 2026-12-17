import { describe, expect, it } from 'vitest';

import { getFreeCallRecordingAllowance } from 'src/logic-functions/domain/get-free-call-recording-allowance.util';

const ORGANIZATION_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: false,
  seats: 2,
  currentPeriodStart: '2026-12-14T00:00:00.000Z',
  currentPeriodEnd: '2027-01-14T00:00:00.000Z',
};

const NOW = new Date('2026-12-17T15:00:00.000Z');

describe('getFreeCallRecordingAllowance', () => {
  it('gives 20 hours per seat for the calendar month on the Organization plan', () => {
    expect(
      getFreeCallRecordingAllowance({
        subscription: ORGANIZATION_SUBSCRIPTION,
        now: NOW,
      }),
    ).toEqual({
      freeMinutes: 2_400,
      usedMinutesKey: 'free-call-minutes:2026-12',
      resetsAt: '2027-01-01T00:00:00.000Z',
    });
  });

  it.each([
    {
      now: '2027-01-31T23:59:59.999Z',
      usedMinutesKey: 'free-call-minutes:2027-01',
      resetsAt: '2027-02-01T00:00:00.000Z',
    },
    {
      now: '2027-01-01T00:30:00.000+01:00',
      usedMinutesKey: 'free-call-minutes:2026-12',
      resetsAt: '2027-01-01T00:00:00.000Z',
    },
  ])(
    'follows the UTC calendar month at $now',
    ({ now, usedMinutesKey, resetsAt }) => {
      expect(
        getFreeCallRecordingAllowance({
          subscription: ORGANIZATION_SUBSCRIPTION,
          now: new Date(now),
        }),
      ).toMatchObject({ usedMinutesKey, resetsAt });
    },
  );

  it('gives 5 hours for the whole trial, whatever the seats', () => {
    expect(
      getFreeCallRecordingAllowance({
        subscription: {
          ...ORGANIZATION_SUBSCRIPTION,
          isTrialing: true,
          seats: 12,
        },
        now: NOW,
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
    { case: 'a NaN seat count', subscription: { seats: Number.NaN } },
    {
      case: 'an infinite seat count',
      subscription: { seats: Number.POSITIVE_INFINITY },
    },
  ])('gives nothing on $case', ({ subscription }) => {
    expect(
      getFreeCallRecordingAllowance({
        subscription: { ...ORGANIZATION_SUBSCRIPTION, ...subscription },
        now: NOW,
      }),
    ).toBeUndefined();
  });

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
      getFreeCallRecordingAllowance({
        subscription: subscriptionWithoutSeats,
        now: NOW,
      }),
    ).toBeUndefined();
  });

  it('gives nothing without a subscription', () => {
    expect(
      getFreeCallRecordingAllowance({ subscription: null, now: NOW }),
    ).toBeUndefined();
  });
});
