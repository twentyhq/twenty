import { type ApplicationBillingPrice } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { toApplicationBillingPricesOrThrow } from 'src/engine/core-modules/application/utils/to-application-billing-prices-or-throw.util';

export const resolveAcceptedBillingPricesOnInstallCompleted = ({
  previousVersion,
  billingPrices,
}: {
  previousVersion: string | null | undefined;
  billingPrices: unknown;
}): ApplicationBillingPrice[] | undefined =>
  isDefined(previousVersion)
    ? undefined
    : toApplicationBillingPricesOrThrow(billingPrices);
