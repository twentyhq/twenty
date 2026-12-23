import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

// A price keeps its identifier across edits: plan inclusion and the Stripe catalog are keyed on it.
export const buildApplicationBillingPrice = ({
  existingBillingPrice,
  billingPriceInput: { label, amountCents, per, freeQuantity, trialPeriodDays },
}: {
  existingBillingPrice?: ApplicationBillingPrice;
  billingPriceInput: Pick<
    ApplicationBillingPriceInput,
    'label' | 'amountCents' | 'per' | 'freeQuantity' | 'trialPeriodDays'
  >;
}): ApplicationBillingPrice => {
  const {
    per: _existingPer,
    freeQuantity: _existingFreeQuantity,
    trialPeriodDays: _existingTrialPeriodDays,
    ...existingFields
  } = existingBillingPrice ?? {
    universalIdentifier: v4(),
    type: 'RECURRING',
    billingPeriod: 'MONTHLY',
  };

  return {
    ...existingFields,
    label: label.trim(),
    amountCents,
    ...(isDefined(per) ? { per } : {}),
    ...(isDefined(freeQuantity) && freeQuantity > 0 ? { freeQuantity } : {}),
    ...(isDefined(trialPeriodDays) && trialPeriodDays > 0
      ? { trialPeriodDays }
      : {}),
  };
};
