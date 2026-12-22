import { type BillableOperations } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';

type BillingOperationAmounts = Record<
  string,
  ApplicationBillingOperationAmount
>;

// An accepted amount never changes; an upgrade only adds the operations the workspace has no amount for yet.
// Amounts set ahead for an operation the installed version does not declare wait for the version that does.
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
