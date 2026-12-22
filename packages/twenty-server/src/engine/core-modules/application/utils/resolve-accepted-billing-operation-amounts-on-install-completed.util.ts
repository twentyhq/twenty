import { isDefined } from 'twenty-shared/utils';

import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';

type BillingOperationAmounts = Record<
  string,
  ApplicationBillingOperationAmount
>;

// An accepted amount never changes; an upgrade only adds the operations the workspace has no amount for yet.
export const resolveAcceptedBillingOperationAmountsOnInstallCompleted = ({
  acceptedBillingOperationAmounts,
  registrationBillingOperationAmounts,
}: {
  acceptedBillingOperationAmounts: BillingOperationAmounts | null | undefined;
  registrationBillingOperationAmounts: BillingOperationAmounts | null;
}): BillingOperationAmounts | undefined =>
  isDefined(registrationBillingOperationAmounts)
    ? {
        ...registrationBillingOperationAmounts,
        ...acceptedBillingOperationAmounts,
      }
    : undefined;
