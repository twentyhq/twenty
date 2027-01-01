import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { isFirstPaymentPending } from 'src/engine/core-modules/billing/utils/is-first-payment-pending.util';

const NOW = new Date('2027-01-10T12:00:00.000Z');

describe('isFirstPaymentPending', () => {
  it.each([
    ['a running trial', SubscriptionStatus.Trialing, '2027-01-15', true],
    ['an unfinished checkout', SubscriptionStatus.Incomplete, null, true],
    [
      'a trial that ended an hour ago',
      SubscriptionStatus.Active,
      '2027-01-10T11:00:00.000Z',
      true,
    ],
    [
      'a trial that ended two days ago',
      SubscriptionStatus.Active,
      '2027-01-08T12:00:00.000Z',
      false,
    ],
    ['a subscription without a trial', SubscriptionStatus.Active, null, false],
    ['a failed renewal', SubscriptionStatus.PastDue, '2026-06-01', false],
  ])('should handle %s', (_label, status, trialEnd, expected) => {
    expect(
      isFirstPaymentPending({
        status,
        trialEnd: trialEnd === null ? null : new Date(trialEnd),
        nowMs: NOW.getTime(),
      }),
    ).toBe(expected);
  });
});
