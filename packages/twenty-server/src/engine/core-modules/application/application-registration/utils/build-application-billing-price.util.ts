import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

const toFreeQuantityField = (
  freeQuantity: number | undefined,
): Pick<ApplicationBillingPrice, 'freeQuantity'> =>
  isDefined(freeQuantity) && freeQuantity > 0 ? { freeQuantity } : {};

const toPlanOverridesField = (
  planOverrides: ApplicationBillingPriceInput['planOverrides'],
): Pick<ApplicationBillingPrice, 'planOverrides'> => {
  if (!isNonEmptyArray(planOverrides)) {
    return {};
  }

  return {
    planOverrides: Object.fromEntries(
      planOverrides.map((planTerms) => [
        planTerms.planKey,
        {
          amountCents: planTerms.amountCents,
          ...toFreeQuantityField(planTerms.freeQuantity),
        },
      ]),
    ),
  };
};

// A price keeps its identifier across edits: plan inclusion and the Stripe catalog are keyed on it.
export const buildApplicationBillingPrice = ({
  existingBillingPrice,
  billingPriceInput: { label, amountCents, per, freeQuantity, planOverrides },
}: {
  existingBillingPrice?: ApplicationBillingPrice;
  billingPriceInput: Pick<
    ApplicationBillingPriceInput,
    'label' | 'amountCents' | 'per' | 'freeQuantity' | 'planOverrides'
  >;
}): ApplicationBillingPrice => {
  const {
    per: _existingPer,
    freeQuantity: _existingFreeQuantity,
    planOverrides: _existingPlanOverrides,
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
    ...toFreeQuantityField(freeQuantity),
    ...toPlanOverridesField(planOverrides),
  };
};
