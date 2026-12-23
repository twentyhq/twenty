import { isNonEmptyString } from '@sniptt/guards';
import { type BillableOperations } from 'twenty-shared/application';

import { ApplicationBillingOperationAmountStatus } from 'src/engine/core-modules/application/dtos/application-billing-operation-amount-status.enum';
import { type ApplicationBillingOperationAmountDTO } from 'src/engine/core-modules/application/dtos/application-billing-operation-amount.dto';
import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';
import { findApplicationBillingOperationAmount } from 'src/engine/core-modules/application/utils/find-application-billing-operation-amount.util';

export const toApplicationBillingOperationAmountDtos = ({
  declaredOperations,
  billingOperationAmounts,
  shouldIncludeUndeclaredOperations,
  installedOperationNames,
}: {
  declaredOperations: BillableOperations;
  billingOperationAmounts: Record<
    string,
    ApplicationBillingOperationAmount
  > | null;
  shouldIncludeUndeclaredOperations: boolean;
  // Operations declared by the versions workspaces are installed on
  installedOperationNames: string[];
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
      status: ApplicationBillingOperationAmountStatus.DECLARED,
    }),
  ),
  ...Object.entries(
    shouldIncludeUndeclaredOperations ? (billingOperationAmounts ?? {}) : {},
  )
    .filter(
      ([operation]) =>
        !Object.prototype.hasOwnProperty.call(declaredOperations, operation),
    )
    .map(([operation, { creditsPerUnitMicro }]) => ({
      operation,
      label: operation,
      creditsPerUnitMicro,
      status: installedOperationNames.includes(operation)
        ? ApplicationBillingOperationAmountStatus.RETIRED
        : ApplicationBillingOperationAmountStatus.PENDING,
    })),
];
