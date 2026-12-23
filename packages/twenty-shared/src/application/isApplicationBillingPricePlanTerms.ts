import { MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS } from '@/application/constants/MaxApplicationBillingPriceAmountCents';
import { isApplicationBillingPriceFreeQuantity } from '@/application/isApplicationBillingPriceFreeQuantity';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

export const isApplicationBillingPricePlanTerms = ({
  planTerms,
  isBilledPerUnit,
}: {
  planTerms: unknown;
  isBilledPerUnit: boolean;
}): boolean => {
  if (!isPlainObject(planTerms)) {
    return false;
  }

  const { amountCents, freeQuantity } = planTerms;

  return (
    typeof amountCents === 'number' &&
    Number.isSafeInteger(amountCents) &&
    amountCents >= 0 &&
    amountCents <= MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS &&
    (!isDefined(freeQuantity) ||
      (isBilledPerUnit && isApplicationBillingPriceFreeQuantity(freeQuantity)))
  );
};
