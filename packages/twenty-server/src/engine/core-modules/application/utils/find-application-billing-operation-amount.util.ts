import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';

export const findApplicationBillingOperationAmount = ({
  billingOperationAmounts,
  operation,
}: {
  billingOperationAmounts:
    | Record<string, ApplicationBillingOperationAmount>
    | null
    | undefined;
  operation: string;
}): ApplicationBillingOperationAmount | undefined =>
  // Own-property only: `constructor` or `__proto__` would resolve to inherited values
  isDefined(billingOperationAmounts) &&
  Object.prototype.hasOwnProperty.call(billingOperationAmounts, operation)
    ? billingOperationAmounts[operation]
    : undefined;
