import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { areApplicationBillingPricesValid } from 'src/engine/core-modules/application/utils/are-application-billing-prices-valid.util';

// Terms are set on the registration only, so a manifest cannot grant them.
// Invalid prices are returned as is, for the caller's validation to reject.
export const omitApplicationBillingPriceTerms = (
  manifestBillingPrices: ApplicationBillingPrice[] | undefined,
): ApplicationBillingPrice[] | undefined =>
  isDefined(manifestBillingPrices) &&
  areApplicationBillingPricesValid(manifestBillingPrices)
    ? manifestBillingPrices.map(
        ({ freeQuantity: _freeQuantity, ...billingPrice }) => billingPrice,
      )
    : manifestBillingPrices;
