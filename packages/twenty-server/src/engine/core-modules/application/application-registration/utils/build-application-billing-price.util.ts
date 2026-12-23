import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

// A price keeps its identifier across edits: plan inclusion and the Stripe catalog are keyed on it.
export const buildApplicationBillingPrice = ({
  existingBillingPrice,
  billingPriceInput: { label, amountCents, per },
}: {
  existingBillingPrice?: ApplicationBillingPrice;
  billingPriceInput: Pick<
    ApplicationBillingPriceInput,
    'label' | 'amountCents' | 'per'
  >;
}): ApplicationBillingPrice => {
  const { per: _existingPer, ...existingFields } = existingBillingPrice ?? {
    universalIdentifier: v4(),
    type: 'RECURRING',
    billingPeriod: 'MONTHLY',
  };

  return {
    ...existingFields,
    label: label.trim(),
    amountCents,
    ...(isDefined(per) ? { per } : {}),
  };
};
