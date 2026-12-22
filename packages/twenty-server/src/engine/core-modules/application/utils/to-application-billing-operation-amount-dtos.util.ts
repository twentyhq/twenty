import { isNonEmptyString } from '@sniptt/guards';
import { type BillableOperations } from 'twenty-shared/application';

import { type ApplicationBillingOperationAmountDTO } from 'src/engine/core-modules/application/dtos/application-billing-operation-amount.dto';
import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';
import { findApplicationBillingOperationAmount } from 'src/engine/core-modules/application/utils/find-application-billing-operation-amount.util';

export const toApplicationBillingOperationAmountDtos = ({
  declaredOperations,
  billingOperationAmounts,
  shouldIncludePendingOperations,
}: {
  declaredOperations: BillableOperations;
  billingOperationAmounts: Record<
    string,
    ApplicationBillingOperationAmount
  > | null;
  shouldIncludePendingOperations: boolean;
}): ApplicationBillingOperationAmountDTO[] => [
  ...Object.entries(declaredOperations).map(
    ([operation, declaredOperation]) => ({
      operation,
      label: isNonEmptyString(declaredOperation?.label)
        ? declaredOperation.label
        : operation,
      creditsPerUnitMicro:
        findApplicationBillingOperationAmount({
          billingOperationAmounts,
          operation,
        })?.creditsPerUnitMicro ?? null,
      isPending: false,
    }),
  ),
  ...Object.entries(
    shouldIncludePendingOperations ? (billingOperationAmounts ?? {}) : {},
  )
    .filter(
      ([operation]) =>
        !Object.prototype.hasOwnProperty.call(declaredOperations, operation),
    )
    .map(([operation, { creditsPerUnitMicro }]) => ({
      operation,
      label: operation,
      creditsPerUnitMicro,
      isPending: true,
    })),
];
