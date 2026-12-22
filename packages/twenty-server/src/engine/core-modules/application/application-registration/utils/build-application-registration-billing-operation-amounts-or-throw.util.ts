import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { type ApplicationBillingOperationAmountInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-operation-amount.input';
import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';

// An operation no published version declares yet is accepted: its amount has to exist
// before the version that declares it is published, or the first upgrades copy none.
export const buildApplicationRegistrationBillingOperationAmountsOrThrow = (
  billingOperationAmountInputs: ApplicationBillingOperationAmountInput[],
): Record<string, ApplicationBillingOperationAmount> => {
  const billingOperationAmounts = new Map<
    string,
    ApplicationBillingOperationAmount
  >();

  for (const {
    operation,
    creditsPerUnitMicro,
  } of billingOperationAmountInputs) {
    if (operation !== operation.trim()) {
      throw new ApplicationRegistrationException(
        `Billing operation "${operation}" starts or ends with a space`,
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
