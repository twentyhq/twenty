import { type BillableOperations } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';

type BillingOperationAmounts = Record<
  string,
  ApplicationBillingOperationAmount
>;

// Accepted amounts are frozen at install: an upgrade may only add amounts the workspace has none for.
export const resolveAcceptedBillingOperationAmountsOnInstallCompleted = ({
  acceptedBillingOperationAmounts,
  registrationBillingOperationAmounts,
  declaredOperations,
}: {
  acceptedBillingOperationAmounts: BillingOperationAmounts | null | undefined;
  registrationBillingOperationAmounts: BillingOperationAmounts | null;
  declaredOperations: BillableOperations;
}): BillingOperationAmounts | undefined => {
  if (!isDefined(registrationBillingOperationAmounts)) {
    return undefined;
  }

  const declaredRegistrationBillingOperationAmounts = Object.fromEntries(
    Object.entries(registrationBillingOperationAmounts).filter(([operation]) =>
      Object.prototype.hasOwnProperty.call(declaredOperations, operation),
    ),
  );

  return {
    ...declaredRegistrationBillingOperationAmounts,
    ...acceptedBillingOperationAmounts,
  };
};
