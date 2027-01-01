import { MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS } from 'twenty-shared/application';

import { convertApplicationBillingPriceAmountToCents } from '@/settings/applications/utils/convertApplicationBillingPriceAmountToCents';

const AMOUNT_IN_DOLLARS_PATTERN = /^\d+(\.\d{1,2})?$/;

export const isValidApplicationBillingPriceAmount = (
  amount: string,
): boolean => {
  const amountCents = convertApplicationBillingPriceAmountToCents(amount);

  return (
    AMOUNT_IN_DOLLARS_PATTERN.test(amount) &&
    amountCents > 0 &&
    amountCents <= MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS
  );
};
