import { type BillableOperations } from 'twenty-shared/application';

import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { type ApplicationBillingOperationAmountInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-operation-amount.input';
import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';

export const buildApplicationRegistrationBillingOperationAmountsOrThrow = ({
  declaredOperations,
  billingOperationAmountInputs,
}: {
  declaredOperations: BillableOperations;
  billingOperationAmountInputs: ApplicationBillingOperationAmountInput[];
}): Record<string, ApplicationBillingOperationAmount> => {
  const billingOperationAmounts = new Map<
    string,
    ApplicationBillingOperationAmount
  >();

  for (const {
    operation,
    creditsPerUnitMicro,
  } of billingOperationAmountInputs) {
    // Own-property only: `constructor` or `__proto__` would pass for a declared operation
    if (!Object.prototype.hasOwnProperty.call(declaredOperations, operation)) {
      throw new ApplicationRegistrationException(
        `Billing operation "${operation}" is not declared by this application`,
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
      );
    }

    if (billingOperationAmounts.has(operation)) {
      throw new ApplicationRegistrationException(
        `Billing operation "${operation}" is set more than once`,
        ApplicationRegistrationExceptionCode.INVALID_INPUT,
      );
    }

    billingOperationAmounts.set(operation, { creditsPerUnitMicro });
  }

  return Object.fromEntries(billingOperationAmounts);
};
