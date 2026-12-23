import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { areApplicationBillingPricesValid } from 'src/engine/core-modules/application/utils/are-application-billing-prices-valid.util';

// A manifest cannot grant terms. Invalid prices pass through for the caller's validation to reject.
export const omitApplicationBillingPriceTerms = (
  manifestBillingPrices: ApplicationBillingPrice[] | undefined,
): ApplicationBillingPrice[] | undefined =>
  isDefined(manifestBillingPrices) &&
  areApplicationBillingPricesValid(manifestBillingPrices)
    ? manifestBillingPrices.map(
        ({
          freeQuantity: _freeQuantity,
          trialPeriodDays: _trialPeriodDays,
          ...billingPrice
        }) => billingPrice,
      )
    : manifestBillingPrices;
