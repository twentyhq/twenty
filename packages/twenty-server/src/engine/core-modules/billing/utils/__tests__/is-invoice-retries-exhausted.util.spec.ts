import { isInvoiceRetriesExhausted } from 'src/engine/core-modules/billing/utils/is-invoice-retries-exhausted.util';

const FAILED_FINAL_ATTEMPT = {
  status: 'open',
  collection_method: 'charge_automatically',
  billing_reason: 'subscription_cycle',
  attempt_count: 4,
  next_payment_attempt: null,
} as const;

describe('isInvoiceRetriesExhausted', () => {
  it('is true for an open renewal invoice whose last retry failed', () => {
    expect(isInvoiceRetriesExhausted(FAILED_FINAL_ATTEMPT)).toBe(true);
  });

  it('is false for a declined upgrade invoice, which Stripe never retries', () => {
    expect(
      isInvoiceRetriesExhausted({
        ...FAILED_FINAL_ATTEMPT,
        billing_reason: 'manual',
        attempt_count: 1,
      }),
    ).toBe(false);
  });

  it('is false while Stripe still has a retry scheduled', () => {
    expect(
      isInvoiceRetriesExhausted({
        ...FAILED_FINAL_ATTEMPT,
        attempt_count: 2,
        next_payment_attempt: 1793000000,
      }),
    ).toBe(false);
  });

  it('is false for an open invoice not attempted yet', () => {
    expect(
      isInvoiceRetriesExhausted({
        ...FAILED_FINAL_ATTEMPT,
        attempt_count: 0,
      }),
    ).toBe(false);
  });

  it('is false once the invoice is paid', () => {
    expect(
      isInvoiceRetriesExhausted({ ...FAILED_FINAL_ATTEMPT, status: 'paid' }),
    ).toBe(false);
  });

  it('is false for invoices paid by bank transfer', () => {
    expect(
      isInvoiceRetriesExhausted({
        ...FAILED_FINAL_ATTEMPT,
        collection_method: 'send_invoice',
      }),
    ).toBe(false);
  });
});
