import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';

// A price keeps its identifier across edits: plan inclusion and the Stripe catalog are keyed on it.
export const buildApplicationBillingPrice = ({
  existingBillingPrice,
  billingPriceInput: { label, amountCents, per, freeQuantity },
}: {
  existingBillingPrice?: ApplicationBillingPrice;
  billingPriceInput: Pick<
    CreateApplicationRegistrationBillingPriceInput,
    'label' | 'amountCents' | 'per' | 'freeQuantity'
  >;
}): ApplicationBillingPrice => {
  const {
    per: _existingPer,
    freeQuantity: _existingFreeQuantity,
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
  };
};
