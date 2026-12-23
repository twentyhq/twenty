import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { type ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';
import { buildApplicationBillingPrice } from 'src/engine/core-modules/application/application-registration/utils/build-application-billing-price.util';
import { areApplicationBillingPricesValid } from 'src/engine/core-modules/application/utils/are-application-billing-prices-valid.util';

export const buildApplicationRegistrationBillingPricesOrThrow = ({
  existingBillingPrices,
  billingPriceInputs,
}: {
  existingBillingPrices: ApplicationBillingPrice[];
  billingPriceInputs: ApplicationBillingPriceInput[];
}): ApplicationBillingPrice[] => {
  const billingPrices = billingPriceInputs.map((billingPriceInput) => {
    const existingBillingPrice = existingBillingPrices.find(
      (billingPrice) =>
        billingPrice.universalIdentifier ===
        billingPriceInput.universalIdentifier,
    );

    if (
      isDefined(billingPriceInput.universalIdentifier) &&
      !isDefined(existingBillingPrice)
    ) {
      throw new ApplicationRegistrationException(
        `Billing price ${billingPriceInput.universalIdentifier} does not exist on this registration`,
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
      );
    }

    return buildApplicationBillingPrice({
      existingBillingPrice,
      billingPriceInput,
    });
  });

  if (!areApplicationBillingPricesValid(billingPrices)) {
    throw new ApplicationRegistrationException(
      'Invalid or duplicated billing prices',
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  return billingPrices;
};
