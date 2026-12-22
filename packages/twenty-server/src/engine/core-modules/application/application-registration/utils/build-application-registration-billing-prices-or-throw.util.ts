import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { type ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';
import { areApplicationBillingPricesValid } from 'src/engine/core-modules/application/utils/are-application-billing-prices-valid.util';

// A price keeps its identifier across edits: plan inclusion and the Stripe catalog are keyed on it.
export const buildApplicationRegistrationBillingPricesOrThrow = ({
  existingBillingPrices,
  billingPriceInputs,
}: {
  existingBillingPrices: ApplicationBillingPrice[];
  billingPriceInputs: ApplicationBillingPriceInput[];
}): ApplicationBillingPrice[] => {
  const billingPrices = billingPriceInputs.map(
    ({ universalIdentifier, label, amountCents, per }) => {
      const existingBillingPrice = existingBillingPrices.find(
        (billingPrice) =>
          billingPrice.universalIdentifier === universalIdentifier,
      );

      if (isDefined(universalIdentifier) && !isDefined(existingBillingPrice)) {
        throw new ApplicationRegistrationException(
          `Billing price ${universalIdentifier} does not exist on this registration`,
          ApplicationRegistrationExceptionCode.INVALID_INPUT,
        );
      }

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
      } satisfies ApplicationBillingPrice;
    },
  );

  if (!areApplicationBillingPricesValid(billingPrices)) {
    throw new ApplicationRegistrationException(
      'Invalid or duplicated billing prices',
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  return billingPrices;
};
