import { CurrencyCode } from '@/constants/CurrencyCode';
import {
  type CreditOneTimeTopUpSubscription,
  isCreditOneTimeTopUpAllowed,
} from '@/utils/billing/isCreditOneTimeTopUpAllowed';

const ALLOWED_SUBSCRIPTION: CreditOneTimeTopUpSubscription = {
  isActive: true,
  isPaidByInvoice: false,
  cancelAt: null,
  cancelAtPeriodEnd: false,
  currency: CurrencyCode.USD,
};

describe('isCreditOneTimeTopUpAllowed', () => {
  it('allows an active subscription charged automatically in USD', () => {
    expect(isCreditOneTimeTopUpAllowed(ALLOWED_SUBSCRIPTION)).toBe(true);
  });

  it('refuses a subscription that is not active', () => {
    expect(
      isCreditOneTimeTopUpAllowed({ ...ALLOWED_SUBSCRIPTION, isActive: false }),
    ).toBe(false);
  });

  it('refuses a subscription paid by invoice', () => {
    expect(
      isCreditOneTimeTopUpAllowed({
        ...ALLOWED_SUBSCRIPTION,
        isPaidByInvoice: true,
      }),
    ).toBe(false);
  });

  it('refuses a subscription canceling at period end', () => {
    expect(
      isCreditOneTimeTopUpAllowed({
        ...ALLOWED_SUBSCRIPTION,
        cancelAtPeriodEnd: true,
      }),
    ).toBe(false);
  });

  it('refuses a subscription with a scheduled cancellation date', () => {
    expect(
      isCreditOneTimeTopUpAllowed({
        ...ALLOWED_SUBSCRIPTION,
        cancelAt: '2026-12-01T00:00:00.000Z',
      }),
    ).toBe(false);
  });

  it('refuses a subscription billed in another currency than USD', () => {
    expect(
      isCreditOneTimeTopUpAllowed({
        ...ALLOWED_SUBSCRIPTION,
        currency: CurrencyCode.EUR,
      }),
    ).toBe(false);
  });

  it('refuses a subscription whose currency is unknown', () => {
    expect(
      isCreditOneTimeTopUpAllowed({
        ...ALLOWED_SUBSCRIPTION,
        currency: undefined,
      }),
    ).toBe(false);
  });
});
