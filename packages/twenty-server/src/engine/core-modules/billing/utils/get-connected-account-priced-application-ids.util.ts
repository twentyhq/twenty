/* @license Enterprise */

import { type DeclaredApplicationPrice } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';

export const getConnectedAccountPricedApplicationIds = (
  declaredPrices: DeclaredApplicationPrice[],
): string[] => [
  ...new Set(
    declaredPrices
      .filter(({ price }) => price.per === 'CONNECTED_ACCOUNT')
      .map(({ applicationId }) => applicationId),
  ),
];
