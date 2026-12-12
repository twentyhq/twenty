import { CombinedGraphQLErrors } from '@apollo/client/errors';

import { isCreditOneTimeTopUpRefusalError } from '@/settings/billing/utils/isCreditOneTimeTopUpRefusalError';

const createBillingError = ({
  code,
  subCode,
}: {
  code: string;
  subCode: string;
}) =>
  new CombinedGraphQLErrors({
    errors: [{ message: 'Refused', extensions: { code, subCode } }],
    data: null,
  });

describe('isCreditOneTimeTopUpRefusalError', () => {
  it.each([
    ['BAD_USER_INPUT', 'BILLING_CREDIT_AMOUNT_INVALID'],
    ['BAD_USER_INPUT', 'BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED'],
    ['FORBIDDEN', 'BILLING_UPGRADE_INVOICE_PAYMENT_FAILED'],
  ])('is true for %s %s, which charged nothing', (code, subCode) => {
    expect(
      isCreditOneTimeTopUpRefusalError(createBillingError({ code, subCode })),
    ).toBe(true);
  });

  it('is false for a Stripe error, whose charge outcome is unknown', () => {
    expect(
      isCreditOneTimeTopUpRefusalError(
        createBillingError({
          code: 'INTERNAL_SERVER_ERROR',
          subCode: 'BILLING_STRIPE_ERROR',
        }),
      ),
    ).toBe(false);
  });

  it('is false for a network error', () => {
    expect(
      isCreditOneTimeTopUpRefusalError(new TypeError('fetch failed')),
    ).toBe(false);
  });
});
