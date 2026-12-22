import { describe, expect, it } from 'vitest';

import { getFreeCallRecordingAllowance } from 'src/logic-functions/domain/get-free-call-recording-allowance.util';

const ORGANIZATION_SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: false,
  seats: 2,
  currentPeriodEnd: '2027-01-14T00:00:00.000Z',
};

const NOW = new Date('2026-12-17T15:00:00.000Z');

describe('getFreeCallRecordingAllowance', () => {
  it.each([
    { planKey: 'ORGANIZATION_V3', hoursPerSeat: 10, freeMinutes: 1_200 },
    { planKey: 'ORGANIZATION_V2', hoursPerSeat: 20, freeMinutes: 2_400 },
    { planKey: 'ENTERPRISE_V2', hoursPerSeat: 20, freeMinutes: 2_400 },
  ])(
    'gives $hoursPerSeat hours per seat for the calendar month on $planKey',
    ({ planKey, freeMinutes }) => {
      expect(
        getFreeCallRecordingAllowance({
          subscription: { ...ORGANIZATION_SUBSCRIPTION, planKey },
          now: NOW,
        }),
      ).toEqual({
        freeMinutes,
        usedMinutesKey: 'free-call-minutes:2026-12',
        resetsAt: '2027-01-01T00:00:00.000Z',
      });
    },
  );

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

  it.each(['PRO_V2', 'ORGANIZATION_V3', 'ENTERPRISE_V2'])(
    'gives 5 hours for the whole trial on %s, whatever the seats',
    (planKey) => {
      expect(
        getFreeCallRecordingAllowance({
          subscription: {
            ...ORGANIZATION_SUBSCRIPTION,
            planKey,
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
    },
  );

  it.each([
    { case: 'the Pro plan', subscription: { planKey: 'PRO_V2' } },
    { case: 'an Early plan', subscription: { planKey: 'ENTERPRISE' } },
    { case: 'an unknown plan', subscription: { planKey: null } },
    { case: 'no billed seat', subscription: { seats: 0 } },
  ])('gives nothing on $case', ({ subscription }) => {
    expect(
      getFreeCallRecordingAllowance({
        subscription: { ...ORGANIZATION_SUBSCRIPTION, ...subscription },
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
